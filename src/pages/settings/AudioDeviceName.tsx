export default function AudioDeviceName({ name, detail }: { name: string; detail?: string }) {
  return (
    <span className="audio-device-name">
      <strong>{name}</strong>
      {detail ? <small>{detail}</small> : null}
    </span>
  );
}
