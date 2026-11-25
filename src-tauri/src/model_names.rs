use regex::{Match, Regex};
use std::ops::Range;
use std::sync::OnceLock;

pub(crate) const GPT_FAMILY: &str = "gpt";

struct Mention<'a> {
    family: &'a str,
    version: Match<'a>,
    span: Range<usize>,
}

fn mentions(text: &str) -> impl Iterator<Item = Mention<'_>> {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    let pattern = PATTERN.get_or_init(|| {
        Regex::new(
            r"(?<family>[A-Za-z]{2,24})[ \t_-]*(?<version>[0-9]+(?:\.[0-9]+)*)(?:[-_][A-Za-z0-9]+)*",
        )
        .expect("valid model name pattern")
    });
    pattern.captures_iter(text).filter_map(move |captures| {
        let span = captures.get(0)?.range();
        let left = text[..span.start].chars().next_back();
        let right = text[span.end..].chars().next();
        if left.is_some_and(identifier_character) || right.is_some_and(identifier_character) {
            return None;
        }
        Some(Mention {
            family: captures.name("family")?.as_str(),
            version: captures.name("version")?,
            span,
        })
    })
}

fn identifier_character(ch: char) -> bool {
    ch.is_ascii_alphanumeric() || matches!(ch, '-' | '_')
}

pub(crate) fn families_in(text: &str) -> impl Iterator<Item = &str> {
    mentions(text).map(|name| name.family)
}

pub(crate) fn term_family(term: &str) -> Option<&str> {
    mentions(term)
        .next()
        .filter(|name| name.span.start == 0)
        .map(|name| name.family)
}

pub(crate) fn restore_versions(raw: &str, mut corrected: String, families: &[&str]) -> String {
    let originals = known_mentions(raw, families);
    if originals.is_empty() {
        return corrected;
    }
    let outputs = known_mentions(&corrected, families);
    if originals.len() != outputs.len()
        || originals
            .iter()
            .zip(&outputs)
            .any(|(before, after)| !before.family.eq_ignore_ascii_case(after.family))
        || originals
            .iter()
            .zip(&outputs)
            .all(|(before, after)| before.version.as_str() == after.version.as_str())
    {
        return corrected;
    }

    let mut edits = Vec::new();
    for (index, (before, after)) in originals.iter().zip(&outputs).enumerate() {
        let next_original = originals
            .get(index + 1)
            .map_or(raw.len(), |name| name.span.start);
        let next_output = outputs
            .get(index + 1)
            .map_or(corrected.len(), |name| name.span.start);
        let ends = aligned_ends(raw, before, next_original, &corrected, after, next_output);
        // Repeated mentions need a matching gap to establish which names correspond.
        if index + 1 < originals.len() && ends.is_none() {
            return corrected;
        }
        if index == 0
            && ends.is_none()
            && !gap_characters(&raw[..before.span.start])
                .eq(gap_characters(&corrected[..after.span.start]))
        {
            return corrected;
        }
        if before.version.as_str() != after.version.as_str() {
            let edit = match ends {
                Some((raw_end, output_end)) => (
                    after.span.start..output_end,
                    &raw[before.span.start..raw_end],
                ),
                None => (after.version.range(), before.version.as_str()),
            };
            edits.push(edit);
        }
    }
    for (span, original) in edits.into_iter().rev() {
        corrected.replace_range(span, original);
    }
    corrected
}

fn known_mentions<'a>(text: &'a str, families: &[&str]) -> Vec<Mention<'a>> {
    mentions(text)
        .filter(|name| {
            families
                .iter()
                .any(|family| name.family.eq_ignore_ascii_case(family))
        })
        .collect()
}

fn aligned_ends(
    raw: &str,
    before: &Mention<'_>,
    raw_limit: usize,
    corrected: &str,
    after: &Mention<'_>,
    output_limit: usize,
) -> Option<(usize, usize)> {
    for raw_end in before.possible_ends(raw, raw_limit) {
        for output_end in after.possible_ends(corrected, output_limit) {
            if gap_characters(&raw[raw_end..raw_limit])
                .eq(gap_characters(&corrected[output_end..output_limit]))
            {
                return Some((raw_end, output_end));
            }
        }
    }
    None
}

impl Mention<'_> {
    fn possible_ends(&self, text: &str, limit: usize) -> [usize; 2] {
        let end = self.span.end;
        let rest = &text[end..limit];
        let tail = rest.trim_start_matches([' ', '\t']);
        let word_len = tail.bytes().take_while(u8::is_ascii_alphanumeric).count();
        // A spaced ASR suffix may be an ordinary word. Only include it if the
        // text following the candidate span also aligns in aligned_ends.
        let extended = if end == self.version.end()
            && tail.len() < rest.len()
            && tail.starts_with(|ch: char| ch.is_ascii_alphabetic())
            && word_len <= 24
        {
            limit - tail.len() + word_len
        } else {
            end
        };
        [end, extended]
    }
}

fn gap_characters(text: &str) -> impl Iterator<Item = char> + '_ {
    text.chars()
        .filter(|ch| ch.is_alphanumeric())
        .map(|ch| ch.to_ascii_lowercase())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn restores_changed_model_versions_without_discarding_other_corrections() {
        let raw = "GPT 6 extra 和 GPT 6.2 extra，还有 gpt-6.2-sol";
        assert_eq!(
            restore_versions(
                raw,
                "GPT-6.2-Sol 和 gpt-6.2-astra，还有 gpt-6-astra。".into(),
                &[GPT_FAMILY],
            ),
            "GPT 6 extra 和 gpt-6.2-astra，还有 gpt-6.2-sol。"
        );
    }

    #[test]
    fn accepts_normalized_model_names_with_the_same_versions() {
        let corrected = "gpt-6-astra 和 gpt-6.2-astra，还有 gpt-6.2-sol";
        assert_eq!(
            restore_versions(
                "GPT 6 extra 和 GPT 6.2 extra，还有 gpt-6.2-sol",
                corrected.into(),
                &[GPT_FAMILY],
            ),
            corrected
        );
    }

    #[test]
    fn avoids_matching_partial_names_or_guessing_alignment() {
        assert!(!families_in("MetaGPT 6、tool-gpt-6、GPT6extra").any(|f| f == "gpt"));
        assert_eq!(
            restore_versions("GPT 6 或 GPT 6.2", "gpt-6.2-sol".into(), &[GPT_FAMILY]),
            "gpt-6.2-sol"
        );
        assert_eq!(
            restore_versions(
                "先用 GPT 6，再用 GPT 6.2",
                "gpt-6.2-sol 和 gpt-6-astra".into(),
                &[GPT_FAMILY],
            ),
            "gpt-6.2-sol 和 gpt-6-astra"
        );
        assert_eq!(
            restore_versions("GPT 6 today", "gpt-6.2-sol today".into(), &[GPT_FAMILY],),
            "GPT 6 today"
        );
    }
}
