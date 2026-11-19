/**
 * 퀘스트 로그 공통 팔레트 (32색, 오리지널).
 * 에셋 후처리 스크립트의 '공통 팔레트 양자화'에도 같은 값을 사용한다.
 */
export const PALETTE = {
  // 무채색
  ink: '#1c1828',
  shadow: '#3a3450',
  slate: '#5c5874',
  stone: '#8a8aa0',
  mist: '#c2c2d2',
  cream: '#f8f0d8',
  white: '#ffffff',
  // 피부·머리
  skinShade: '#c88a64',
  skin: '#f0c09a',
  hairDark: '#4a2c20',
  hair: '#7a4a2c',
  hairLight: '#b07440',
  // 빨강·주황·노랑
  wine: '#7a2430',
  red: '#c8403c',
  orange: '#e8843c',
  gold: '#f0c048',
  lemon: '#f8e888',
  // 초록
  forest: '#2c5a3c',
  green: '#4c9a4c',
  lime: '#9ad05c',
  teal: '#2c8a8a',
  mint: '#a8e8c8',
  // 파랑·하늘
  navy: '#24346c',
  blue: '#3c6cc8',
  sky: '#7cb4f0',
  ice: '#c8e8f8',
  // 보라·분홍
  plum: '#4c2c6c',
  purple: '#8050c0',
  pink: '#e888b8',
  // 갈색·금속
  leatherDark: '#5c3c24',
  leather: '#946038',
  steel: '#a8b0c0',
} as const;

export const PALETTE_HEX: string[] = Object.values(PALETTE);
