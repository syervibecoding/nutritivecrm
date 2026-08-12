import { AbsoluteFill } from "remotion";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { Background } from "./components/Background";
import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2Dashboard } from "./scenes/Scene2Dashboard";
import { Scene3Patients } from "./scenes/Scene3Patients";
import { Scene4WhatsApp } from "./scenes/Scene4WhatsApp";
import { Scene5Close } from "./scenes/Scene5Close";

const T = springTiming({ config: { damping: 200 }, durationInFrames: 22 });

export const MainVideo: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={110}>
        <Scene1Hook />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={T} />
      <TransitionSeries.Sequence durationInFrames={165}>
        <Scene2Dashboard />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={T} />
      <TransitionSeries.Sequence durationInFrames={160}>
        <Scene3Patients />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T} />
      <TransitionSeries.Sequence durationInFrames={170}>
        <Scene4WhatsApp />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T} />
      <TransitionSeries.Sequence durationInFrames={135}>
        <Scene5Close />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </AbsoluteFill>
);

// 110+165+160+170+135 = 740 frames minus 4 transitions x 22 = 88 -> 652 frames (~21.7s @30fps)
export const TOTAL_FRAMES = 652;
