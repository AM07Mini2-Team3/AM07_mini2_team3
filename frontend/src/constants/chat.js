export const CHAT_MAX_LENGTH = 500;

export const CHAT_TEXT = {
  placeholder: `질문을 입력하세요 (최대 ${CHAT_MAX_LENGTH}자)`,
  loading: '답변을 작성하고 있어요…',
  emptyAnswer: '답변을 받지 못했어요.',
};

// 챗봇 화면 하단 예시 질문
export const CHAT_EXAMPLES = [
  '내 남은 연차 며칠이야?',
  '경조사 휴가는 어떻게 되나요?',
  '반차는 몇 시부터야?',
  '내 비품 신청 상태',
  '자기계발비 지원 한도',
];

// 홈 화면 추천 질문
export const HOME_QUICK_QUESTIONS = [
  { text: '경조사 휴가는 며칠까지 쓸 수 있나요?', hint: '사내 규정 · 취업규칙' },
  { text: '자기계발비는 얼마까지 지원되나요?', hint: '복리후생 안내' },
  { text: '내가 신청한 비품 승인됐어?', hint: '내 데이터 조회' },
];