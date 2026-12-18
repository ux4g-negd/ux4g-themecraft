import { Icon } from './Icon';

// Shown at the top of a tab when this file has nothing Theme Craft can write to,
// so the user learns it before editing rather than when Apply fails.
export default function BlockedNotice({ message }: { message: string }) {
  return (
    <div className="blocked-notice" role="alert">
      <Icon name="block" size={16} weight={600} />
      <div>
        <strong>Theme Craft can’t change this file</strong>
        <p>{message}</p>
      </div>
    </div>
  );
}
