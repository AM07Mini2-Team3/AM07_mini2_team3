import Card from '../components/atoms/Card.jsx';
import Icon from '../components/atoms/Icon.jsx';
import EmptyState from '../components/molecules/EmptyState.jsx';

export default function DocumentAutomationPage() {
  return (
    <main className="flex flex-col gap-6 px-1 pb-20 pt-2 md:px-2 md:pt-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-page-title font-bold leading-tight tracking-tight">문서 자동화</h1>
        <p className="text-body text-fg-muted">문서 작성을 자동으로 도와주는 기능이에요.</p>
      </header>

      <Card>
        <EmptyState
          icon={<Icon name="fileText" size={22} />}
          title="문서 자동화 기능을 준비하고 있어요"
          description="곧 이곳에서 사용할 수 있어요."
        />
      </Card>
    </main>
  );
}