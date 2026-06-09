import { Age } from "../../database/entity/root/Age";
import { GenderType } from "../../database/entity/root/enums";
import {DifficultyLevel} from "../gym-class/enum";

export interface IGymClassWeeklyScheduleInput {
  gymClassId: string;
  day: number;
  openTime: string;
  duration?: number;
  closeAllDay: boolean;
  isPrivate: Boolean;
  gymStudioId: string;
  difficultyLevel: DifficultyLevel;
  gender: GenderType;
  age: Age;
  spots: number;
  instructorIds: string[];
  createdAt: Date;
  updatedAt: Date;
}