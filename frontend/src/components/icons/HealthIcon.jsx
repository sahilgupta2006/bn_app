import * as React from "react"
import Svg, { Path } from "react-native-svg"
const SvgComponent = ({size=52, ...props}) => (
  <Svg xmlns="http://www.w3.org/2000/svg" height={size} width={size} viewBox="0 0 72 72" {...props}>
    <Path
      fill="none"
      stroke="#000"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M11 36.873h9.227l5.486-7.232 5.237 13.466 5.736-15.71 5.361 17.206 6.11-7.73H61"
    />
  </Svg>
)
export default SvgComponent
