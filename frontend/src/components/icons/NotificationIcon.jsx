import * as React from "react"
import Svg, { Circle, Path, G } from "react-native-svg"
const SvgComponent = ({size=52, ...props}) => (
  <Svg xmlns="http://www.w3.org/2000/svg" height={size} width={size} viewBox="0 0 72 72" {...props}>
    <Circle
      cx={35.61}
      cy={57.772}
      r={5}
      fill="#f1b31c"
      stroke="#f1b31c"
      strokeMiterlimit={10}
      strokeWidth={2}
    />
    <Path
      fill="#fcea2b"
      d="M56.105 56.782s-2.059-3.766-3.254-9.585c-1.352-6.584-1.88-15.515-2.246-19.415-.775-8.247-6.716-15-15-15h-.5c-8.284 0-14.225 6.753-15 15-.367 3.9-.894 12.831-2.246 19.415-1.196 5.82-3.254 9.585-3.254 9.585h41.5z"
    />
    <G fill="none" stroke="#000" strokeLinecap="round" strokeLinejoin="round">
      <Path
        strokeWidth={2}
        d="M30.105 13.283a5 5 0 0 1 10 0M40.087 60a5 5 0 0 1-8.966-.002"
      />
      <Path
        strokeMiterlimit={10}
        strokeWidth={1.818}
        d="M56.105 56.782s-2.059-3.766-3.254-9.585c-1.352-6.584-1.88-15.515-2.246-19.415-.775-8.247-6.716-15-15-15h-.5c-8.284 0-14.225 6.753-15 15-.367 3.9-.894 12.831-2.246 19.415-1.196 5.82-3.254 9.585-3.254 9.585h41.5z"
      />
    </G>
  </Svg>
)
export default SvgComponent
