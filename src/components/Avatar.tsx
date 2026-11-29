// Os 6 avatares aprovados (docs/avatares-aprovados.svg), com a ponta embaixo marcando a posição.
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

export type AvatarId = 1 | 2 | 5 | 6 | 7 | 8;
export const AVATAR_IDS: AvatarId[] = [1, 2, 5, 6, 7, 8];

// viewBox -56 -60 112 122: a ponta do alfinete fica em y = 58, ou seja a ~97% da altura.
export const AVATAR_ANCHOR = { x: 0.5, y: 118 / 122 };

const RING: Record<AvatarId, [string, string]> = {
  1: ['#D4537E', '#FBEAF0'],
  2: ['#D85A30', '#FAECE7'],
  5: ['#BA7517', '#FAEEDA'],
  6: ['#378ADD', '#E6F1FB'],
  7: ['#185FA5', '#E6F1FB'],
  8: ['#E24B4A', '#FCEBEB'],
};

const eyes = (y: number, fill = '#2C2C2A') => (
  <>
    <Circle cx={-5} cy={y} r={1.8} fill={fill} />
    <Circle cx={5} cy={y} r={1.8} fill={fill} />
  </>
);

function Face({ id }: { id: AvatarId }) {
  switch (id) {
    case 1:
      return (
        <>
          <Path d="M-19 -4 Q-19 -26 0 -26 Q19 -26 19 -4 L20 24 L-20 24Z" fill="#6B3E1F" />
          <Ellipse cy={44} rx={27} ry={20} fill="#D4537E" />
          <Rect x={-5} y={8} width={10} height={12} fill="#F5C9A6" />
          <Circle cy={-4} r={16} fill="#F5C9A6" />
          <Path d="M-16 -8 Q-12 -23 0 -22 Q13 -23 16 -8 Q6 -17 -16 -8Z" fill="#6B3E1F" />
          {eyes(-3)}
          <Path d="M-5 4 Q0 8 5 4" stroke="#993556" strokeWidth={1.6} fill="none" />
        </>
      );
    case 2:
      return (
        <>
          <Circle cy={-25} r={8} fill="#2C2C2A" />
          <Ellipse cy={44} rx={27} ry={20} fill="#1D9E75" />
          <Rect x={-5} y={8} width={10} height={12} fill="#A86B45" />
          <Circle cy={-4} r={16} fill="#A86B45" />
          <Path d="M-16 -5 Q-16 -22 0 -22 Q16 -22 16 -5 Q8 -15 -16 -5Z" fill="#2C2C2A" />
          {eyes(-3)}
          <Path d="M-5 4 Q0 8 5 4" stroke="#712B13" strokeWidth={1.6} fill="none" />
          <Circle cx={-16} cy={2} r={2} fill="#EF9F27" />
          <Circle cx={16} cy={2} r={2} fill="#EF9F27" />
        </>
      );
    case 5:
      return (
        <>
          <Path d="M-20 -4 Q-20 -25 0 -25 Q20 -25 20 -4 L20 10 L-20 10Z" fill="#3B2416" />
          <Ellipse cy={44} rx={27} ry={20} fill="#2C2C2A" />
          <Rect x={-5} y={8} width={10} height={12} fill="#E0A97E" />
          <Circle cy={-4} r={16} fill="#E0A97E" />
          <Path d="M-17 -7 Q-14 -23 0 -22 Q14 -23 17 -7 L-17 -7Z" fill="#3B2416" />
          <Circle cx={-6} cy={-3} r={4.5} stroke="#2C2C2A" strokeWidth={1.5} fill="none" />
          <Circle cx={6} cy={-3} r={4.5} stroke="#2C2C2A" strokeWidth={1.5} fill="none" />
          <Path d="M-1.5 -3 L1.5 -3" stroke="#2C2C2A" strokeWidth={1.5} />
          <Circle cx={-6} cy={-3} r={1.5} fill="#2C2C2A" />
          <Circle cx={6} cy={-3} r={1.5} fill="#2C2C2A" />
          <Path d="M-5 5 Q0 9 5 5" stroke="#993556" strokeWidth={1.6} fill="none" />
        </>
      );
    case 6:
      return (
        <>
          <Ellipse cy={44} rx={29} ry={20} fill="#378ADD" />
          <Rect x={-6} y={8} width={12} height={12} fill="#F5C9A6" />
          <Circle cy={-4} r={16} fill="#F5C9A6" />
          <Path d="M-16 -6 Q-16 -23 0 -23 Q16 -23 16 -6 L13 -12 L-13 -12Z" fill="#3B2416" />
          {eyes(-3)}
          <Path d="M-5 5 Q0 8 5 5" stroke="#712B13" strokeWidth={1.6} fill="none" />
        </>
      );
    case 7:
      return (
        <>
          <Ellipse cy={44} rx={29} ry={20} fill="#639922" />
          <Rect x={-6} y={8} width={12} height={12} fill="#E0A97E" />
          <Circle cy={-4} r={16} fill="#E0A97E" />
          <Path d="M-16 -6 Q-16 -23 0 -23 Q16 -23 16 -6 L13 -12 L-13 -12Z" fill="#1a1a1a" />
          <Path d="M-16 -2 Q-15 16 0 16 Q15 16 16 -2 Q9 7 0 7 Q-9 7 -16 -2Z" fill="#1a1a1a" />
          {eyes(-4, '#1a1a1a')}
          <Path d="M-4 9 Q0 11 4 9" stroke="#F0997B" strokeWidth={1.6} fill="none" />
        </>
      );
    case 8:
      return (
        <>
          <Ellipse cy={44} rx={29} ry={20} fill="#2C2C2A" />
          <Rect x={-6} y={8} width={12} height={12} fill="#A86B45" />
          <Circle cy={-3} r={16} fill="#A86B45" />
          <Path d="M-17 -8 Q-16 -26 0 -26 Q16 -26 17 -8Z" fill="#E24B4A" />
          <Path d="M0 -10 L26 -10 Q26 -5 19 -5 L0 -5Z" fill="#A32D2D" />
          {eyes(-1, '#1a1a1a')}
          <Path d="M-5 6 Q0 10 5 6" stroke="#4A1B0C" strokeWidth={1.6} fill="none" />
        </>
      );
  }
}

export function Avatar({ id, size = 56, heading = null }: { id: AvatarId; size?: number; heading?: number | null }) {
  const [ring, bg] = RING[id];
  return (
    <Svg width={size} height={(size * 122) / 112} viewBox="-56 -60 112 122">
      <Defs>
        <ClipPath id={`cl${id}`}>
          <Circle cx={0} cy={0} r={37} />
        </ClipPath>
      </Defs>
      {heading != null && (
        <G rotation={heading} origin="0, 0">
          <Path d="M0 -58 L-8 -45 L8 -45Z" fill="#185FA5" />
        </G>
      )}
      <Path d="M-12 36 L0 58 L12 36Z" fill={ring} />
      <Circle r={42} fill={ring} />
      <Circle r={37} fill={bg} />
      <G clipPath={`url(#cl${id})`}>
        <Face id={id} />
      </G>
    </Svg>
  );
}
