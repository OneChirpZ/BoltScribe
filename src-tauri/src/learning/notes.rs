use super::{
    validation::{key, sensitive},
    EntryValue,
};
use crate::model_names;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;

const MAX_NOTE_CHARS: usize = 180;
const MAX_PROMPT_NOTES: usize = 4;

#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CorrectionNote {
    pub text: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub model_family: Option<String>,
}

impl CorrectionNote {
    pub(super) fn validated(self, term: &str) -> Option<Self> {
        let text = self.text.trim();
        if text.is_empty()
            || text.chars().count() > MAX_NOTE_CHARS
            || text.chars().any(char::is_control)
            || text.contains("{{")
            || sensitive(text)
        {
            return None;
        }
        let mut model_family = None;
        if let Some(family) = self.model_family {
            let family = family.trim();
            let term_family = model_names::term_family(term)?;
            if !term_family.eq_ignore_ascii_case(family) {
                return None;
            }
            model_family = Some(term_family.to_ascii_lowercase());
        }
        Some(Self {
            text: text.to_owned(),
            model_family,
        })
    }
}

pub(super) fn select(
    candidates: impl IntoIterator<Item = EntryValue>,
    raw_text: &str,
) -> Vec<EntryValue> {
    let input = raw_text.to_lowercase();
    let families: HashSet<_> = model_names::families_in(raw_text)
        .map(str::to_ascii_lowercase)
        .collect();
    let mut seen = HashSet::new();
    candidates
        .into_iter()
        .filter(|value| {
            let Some(note) = value.note.as_ref().filter(|_| value.enabled) else {
                return false;
            };
            let scope = match &note.model_family {
                Some(family) if families.contains(family) => family.clone(),
                Some(_) => return false,
                None => {
                    let term = key(&value.term);
                    let matches = input.contains(&term)
                        || value
                            .from
                            .as_ref()
                            .is_some_and(|source| input.contains(&key(source)));
                    if !matches {
                        return false;
                    }
                    term
                }
            };
            seen.insert((scope, note.text.clone()))
        })
        .take(MAX_PROMPT_NOTES)
        .collect()
}
