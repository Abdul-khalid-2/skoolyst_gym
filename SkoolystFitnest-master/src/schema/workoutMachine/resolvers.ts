import Context from '../context';

import { WorkoutMachine } from '../../database/entity/WorkoutMachine';
import { StatusFilterInterface } from '../../interfaces/index';
import { WorkoutMachineInputInterface, WorkoutMachineResultInterface } from './interfaces';

export const resolvers = {
  Query: {
    workoutMachines(
      _: any,
      { filter }: { filter: StatusFilterInterface },
      context: Context
    ): Promise<WorkoutMachine[]> {
      return context.workoutMachine.getAll(filter);
    },
  },

  Mutation: {
    workoutMachineUpsert(
      _: any,
      { input }: { input: WorkoutMachineInputInterface },
      context: Context
    ): Promise<WorkoutMachineResultInterface> {
      return context.workoutMachine.save(input);
    },
  },
};
