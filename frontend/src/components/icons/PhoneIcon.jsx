import * as React from "react"
import Svg, { Path, G, Circle } from "react-native-svg"
const SvgComponent = ({size=52, ...props}) => (
  <Svg xmlns="http://www.w3.org/2000/svg" height={size} width={size} viewBox="0 0 72 72" {...props}>
    <Path
      fill="#9B9B9A"
      d="M52.5 64.764h-33a1 1 0 0 1-1-1v-56a1 1 0 0 1 1-1h33a1 1 0 0 1 1 1v56a1 1 0 0 1-1 1z"
    />
    <Path
      fill="#D0CFCE"
      d="M48.034 55H23.966a.966.966 0 0 1-.966-.966V13.966c0-.534.433-.966.966-.966h24.068c.534 0 .966.432.966.966v40.068a.966.966 0 0 1-.966.966z"
    />
    <Path fill="#FFF" d="M31 10h10-10z" />
    <G stroke="#000" strokeMiterlimit={10}>
      <Path
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M52.5 64.764h-33a1 1 0 0 1-1-1v-56a1 1 0 0 1 1-1h33a1 1 0 0 1 1 1v56a1 1 0 0 1-1 1z"
      />
      <Path
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M48.034 55H23.966a.966.966 0 0 1-.966-.966V13.966c0-.534.433-.966.966-.966h24.068c.534 0 .966.432.966.966v40.068a.966.966 0 0 1-.966.966z"
      />
      <Circle cx={36} cy={60} r={2} />
      <Path
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M31 10h10-10z"
      />
    </G>
  </Svg>
)
export default SvgComponent
