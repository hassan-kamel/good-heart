import { colors } from '@good-heart/design-system';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { isRtl } from '../lib/rtl';

const LEFT = 'M15 6l-6 6 6 6';
const RIGHT = 'M9 6l6 6-6 6';

/**
 * Design v2 line icons (24px grid, round caps). Paths come from
 * `design v2/screens/*.html` and `handoff/qalb-saleem-design/source`, so the
 * app and the mockups share one icon set.
 */
export type IconName =
  | 'home'
  | 'checklist'
  | 'mic'
  | 'chart'
  | 'profile'
  | 'chevronStart'
  | 'back'
  | 'flame'
  | 'mosque'
  | 'book'
  | 'check'
  | 'info'
  | 'lock'
  | 'moon'
  | 'sparkle'
  | 'signOut'
  | 'x'
  | 'star'
  | 'plus'
  | 'trophy'
  | 'mail'
  | 'phone'
  | 'link'
  | 'users'
  | 'clock'
  | 'chevronDown'
  | 'eye'
  | 'eyeOff'
  | 'bars'
  | 'shield'
  | 'hand'
  | 'review';

export function Icon({
  name,
  size = 22,
  color = colors.text,
  strokeWidth = 1.8,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const common = {
    fill: 'none',
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {renderPaths(name, common, color)}
    </Svg>
  );
}

function renderPaths(
  name: IconName,
  common: {
    fill: string;
    stroke: string;
    strokeWidth: number;
    strokeLinecap: 'round';
    strokeLinejoin: 'round';
  },
  color: string,
) {
  switch (name) {
    case 'home':
      return (
        <>
          <Path d="m3 10 9-7 9 7" {...common} />
          <Path d="M5 9.5V20h14V9.5" {...common} />
          <Path d="M9 20v-6h6v6" {...common} />
        </>
      );
    case 'checklist':
      return (
        <>
          <Path d="M8 6h12M8 12h12M8 18h12" {...common} />
          <Path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2" {...common} />
        </>
      );
    case 'mic':
      return (
        <>
          <Rect x={9} y={3} width={6} height={11} rx={3} {...common} />
          <Path d="M5 11a7 7 0 0 0 14 0M12 18v3" {...common} />
        </>
      );
    case 'chart':
      return (
        <>
          <Path d="M3 3v18h18" {...common} />
          <Path d="m7 14 4-4 4 4 5-7" {...common} />
          <Path d="M17 7h3v3" {...common} />
        </>
      );
    case 'profile':
      return (
        <>
          <Circle cx={12} cy={8} r={4} {...common} />
          <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" {...common} />
        </>
      );
    case 'chevronStart':
      // Onward: left in Arabic, right in English.
      return <Path d={isRtl() ? LEFT : RIGHT} {...common} />;
    case 'back':
      return <Path d={isRtl() ? RIGHT : LEFT} {...common} />;
    case 'flame':
      return (
        <Path
          d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"
          {...common}
        />
      );
    case 'mosque':
      return (
        <>
          <Path d="M4 21V8l8-5 8 5v13" {...common} />
          <Path d="M9 21v-6h6v6" {...common} />
        </>
      );
    case 'book':
      return (
        <>
          <Path
            d="M12 6c-2-1.5-4.5-2-8-2v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4c-3.5 0-6 .5-8 2z"
            {...common}
          />
          <Path d="M12 6v14" {...common} />
        </>
      );
    case 'check':
      return <Path d="M5 12.5l4.5 4.5L19 7.5" {...common} />;
    case 'info':
      return (
        <>
          <Circle cx={12} cy={12} r={9} {...common} />
          <Path d="M12 11v5" {...common} />
          <Circle cx={12} cy={8} r={0.6} fill={color} stroke={color} />
        </>
      );
    case 'lock':
      return (
        <>
          <Rect x={5} y={11} width={14} height={10} rx={2} {...common} />
          <Path d="M8 11V8a4 4 0 0 1 8 0v3" {...common} />
        </>
      );
    case 'moon':
      return (
        <Path
          d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"
          {...common}
        />
      );
    case 'sparkle':
      return (
        <Path
          d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"
          {...common}
        />
      );
    case 'signOut':
      return (
        <>
          <Path d="M10 4H5v16h5" {...common} />
          <Path d="M14 8l-4 4 4 4M10 12h10" {...common} />
        </>
      );
    case 'x':
      return <Path d="M6 6l12 12M18 6 6 18" {...common} />;
    case 'star':
      return (
        <Path
          d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"
          {...common}
        />
      );
    case 'plus':
      return <Path d="M12 5v14M5 12h14" {...common} />;
    case 'trophy':
      return (
        <Path
          d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"
          {...common}
        />
      );
    case 'mail':
      return (
        <>
          <Rect x={3} y={5} width={18} height={14} rx={3} {...common} />
          <Path d="m4 7 8 6 8-6" {...common} />
        </>
      );
    case 'phone':
      return (
        <>
          <Rect x={7} y={2.5} width={10} height={19} rx={2.5} {...common} />
          <Path d="M11 18.5h2" {...common} />
        </>
      );
    case 'link':
      return (
        <>
          <Path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" {...common} />
          <Path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" {...common} />
        </>
      );
    case 'users':
      return (
        <Path
          d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3"
          {...common}
        />
      );
    case 'clock':
      return (
        <>
          <Circle cx={12} cy={12} r={9} {...common} />
          <Path d="M12 7v5l3 2" {...common} />
        </>
      );
    case 'chevronDown':
      return <Path d="m6 9 6 6 6-6" {...common} />;
    case 'eye':
    case 'eyeOff':
      return (
        <>
          <Path
            d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
            {...common}
          />
          <Circle cx={12} cy={12} r={3} {...common} />
          {name === 'eyeOff' ? <Path d="M4 4l16 16" {...common} /> : null}
        </>
      );
    case 'bars':
      return <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...common} />;
    case 'shield':
      return (
        <>
          <Path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" {...common} />
          <Path d="m9 12 2 2 4-4" {...common} />
        </>
      );
    case 'hand':
      return (
        <>
          <Path d="M9 11V5a2 2 0 0 1 4 0v6" {...common} />
          <Path
            d="M13 10a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3l-3-5a2 2 0 0 1 3-2l2 2"
            {...common}
          />
        </>
      );
    case 'review':
      return (
        <>
          <Path d="M10 6h10M10 12h10M10 18h10" {...common} />
          <Path
            d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"
            {...common}
          />
        </>
      );
  }
}
