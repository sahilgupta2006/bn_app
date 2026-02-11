import * as React from "react"
import Svg, { Path, G } from "react-native-svg"
const HomeIcon = ({size=52, ...props}) => (
  <Svg xmlns="http://www.w3.org/2000/svg" height={size} width={size} viewBox="0 0 72 72" {...props}>
    <Path
      fill="#d0cfce"
      d="m42.277 59.852-.013-18.255-12.187-.053-.044 18.355H16.756l-.695-25.16.02-5.719 19.94-20.082 19.96 19.959-.004 14.461-.466 16.58-13.234-.086z"
    />
    <G
      fill="none"
      stroke="#000"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
    >
      <Path d="M41.99 59.95h11.992c.55 0 1-.45 1-1V34.014M17.058 34.013V58.95c0 .55.45 1 1 1h12.135" />
      <Path d="M8.492 35.595 36.017 7.977l27.58 27.37M41.815 59.933V41.627h-11.59v18.306" />
    </G>
  </Svg>
)
export default HomeIcon
