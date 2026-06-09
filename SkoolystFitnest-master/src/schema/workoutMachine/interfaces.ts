import { WorkoutMachine } from '../../database/entity/WorkoutMachine';
import {GlobalStatusType} from "../root/enum";

export interface WorkoutMachineInputInterface {
  id?: string;
  name: string;
  icon: string;
  status: GlobalStatusType;
}

export interface WorkoutMachineResultInterface {
  workoutMachine?: WorkoutMachine;
  errors?: string[];
}
