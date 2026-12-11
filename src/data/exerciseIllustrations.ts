import bentRowImg from '../assets/images/bent_row_anatomy_guide_1796810555043.jpg';
import bulgarianSplitImg from '../assets/images/bulgarian_split_squat_guide_1796810882693.jpg';
import calfRaiseImg from '../assets/images/calf_raise_anatomy_guide_1796912130305.jpg';
import deadBugImg from '../assets/images/dead_bug_anatomy_guide_1796913635170.jpg';
import dumbbellPulloverImg from '../assets/images/dumbbell_pullover_anatomy_guide_1796913636672.jpg';
import ezBicepCurlImg from '../assets/images/ez_bicep_curl_guide_1796810881774.jpg';
import hipThrustImg from '../assets/images/hip_thrust_anatomy_guide_1796912125366.jpg';
import inclinePressImg from '../assets/images/incline_db_press_guide_1796810881753.jpg';
import kettlebellSwingImg from '../assets/images/kettlebell_swing_anatomy_guide_1796912126191.jpg';
import lateralRaiseImg from '../assets/images/lateral_raise_db_guide_1796810880836.jpg';
import plankBallImg from '../assets/images/plank_ball_anatomy_guide_1796912127542.jpg';
import pullupImg from '../assets/images/pullup_anatomy_guide_1796810555622.jpg';
import rdlImg from '../assets/images/rdl_anatomy_guide_1796810552518.jpg';
import reverseCrunchImg from '../assets/images/reverse_crunch_anatomy_guide_1796913635621.jpg';
import shoulderPressImg from '../assets/images/shoulder_press_anatomy_guide_1796810554555.jpg';
import sideLyingHipAbductionImg from '../assets/images/side_lying_hip_abduction_guide_1796913634019.jpg';
import sidePlankImg from '../assets/images/side_plank_anatomy_guide_1796913636433.jpg';
import slidingHamstringCurlImg from '../assets/images/sliding_hamstring_curl_guide_1796913636572.jpg';
import squatImg from '../assets/images/squat_anatomy_guide_1796810553260.jpg';
import stationaryBikeImg from '../assets/images/stationary_bike_guide_1796810883322.jpg';
import treadmillIntervalsImg from '../assets/images/treadmill_intervals_anatomy_guide_1796912126905.jpg';
import tricepExtensionImg from '../assets/images/tricep_extension_anatomy_guide_1796912127127.jpg';
import type { ExerciseIllustrationPlateKey } from '../utils/exerciseLibrary';

export const PLATE_IMAGE_SRC: Record<ExerciseIllustrationPlateKey, string> = {
  shoulder_press: shoulderPressImg,
  bent_row: bentRowImg,
  incline_press: inclinePressImg,
  lateral_raise: lateralRaiseImg,
  bicep_curl: ezBicepCurlImg,
  tricep_extension: tricepExtensionImg,
  squat: squatImg,
  rdl: rdlImg,
  hip_thrust: hipThrustImg,
  calf_raise: calfRaiseImg,
  stationary_bike: stationaryBikeImg,
  treadmill_intervals: treadmillIntervalsImg,
  pullup: pullupImg,
  plank_ball: plankBallImg,
  bulgarian_split_squat: bulgarianSplitImg,
  kettlebell_swing: kettlebellSwingImg,
  side_lying_hip_abduction: sideLyingHipAbductionImg,
  dead_bug: deadBugImg,
  reverse_crunch: reverseCrunchImg,
  side_plank: sidePlankImg,
  dumbbell_pullover: dumbbellPulloverImg,
  sliding_hamstring_curl: slidingHamstringCurlImg,
};
