// src/swagger/swagger-examples.ts
// 여러 컨트롤러에서 똑같이 쓰는 Swagger 응답 예시를 한곳에 모아둡니다.

// 우리 공통 응답 모양 { isSuccess, code, message, result }를 만들어주는 도우미입니다.
export const success = (code: string, message: string, result: unknown) => ({
  example: { isSuccess: true, code, message, result },
});

export const failure = (code: string, message: string) => ({
  example: { isSuccess: false, code, message, result: null },
});

// 토큰이 필요한 모든 API에 붙는 401 응답입니다.
export const UNAUTHORIZED_RESPONSE = {
  status: 401,
  description: '토큰이 없거나 유효하지 않음 (만료 시 AUTH401_4, 위조 시 AUTH401_3)',
  schema: failure('AUTH401_2', '로그인이 필요한 요청입니다.'),
};
