import * as React from "react"
import Svg, { Path } from "react-native-svg"
const SvgComponent = ({size=52, ...props}) => (
  <Svg xmlns="http://www.w3.org/2000/svg" height={size} width={size} viewBox="0 0 72 72" {...props}>
    <Path fill="#fff" d="M53.545 28 48.35 67H24.6l-5.92-39z" />
    <Path fill="#d0cfce" d="M43.404 28 38.35 67h10l5.054-39z" />
    <Path
      fill="none"
      stroke="#000"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={10}
      strokeWidth={2}
      d="m17 17 7.6 50h23.75L55 17"
    />
  </Svg>
)
export default SvgComponent
