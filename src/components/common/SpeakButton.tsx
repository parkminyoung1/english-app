import { Icon } from '@/components/common/Icon';
import { useSpeech } from '@/hooks/useSpeech';

interface SpeakButtonProps {
  text: string;
  label?: string;
}

export function SpeakButton({ text, label = '발음 듣기' }: SpeakButtonProps) {
  const { speak, supported } = useSpeech();

  if (!supported) {
    return <p className="hint">이 브라우저는 발음 듣기를 지원하지 않습니다.</p>;
  }

  return (
    <button type="button" className="btn btn-speak" onClick={() => speak(text)}>
      <Icon name="speaker" /> {label}
    </button>
  );
}
