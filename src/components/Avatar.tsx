import { avatarSource, avatarVariant } from '../ui/avatar';

export function Avatar({ id }: { id: string }) {
  return <img className="avatar" width="96" height="96" src={avatarSource(avatarVariant(id))} alt="" draggable={false} />;
}
