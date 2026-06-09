import { SelectQueryBuilder, In, Connection } from 'typeorm';

import { StatusFilterInterface } from '../../interfaces';
import BaseModel from '../baseModel';
import Context from '../context';

import { WorkoutMachine as WorkoutMachineEntity } from '../../database/entity/WorkoutMachine';
import { WorkoutMachineInputInterface, WorkoutMachineResultInterface } from './interfaces';
import { workoutMachineError } from './enum';
import { hashObject } from '../../shared/lib/util';
import { redis as redisConfig, serviceName } from './../../shared/config';

export default class WorkoutMachine extends BaseModel {
  constructor(connection: Connection, context: Context) {
    super(connection, connection.getRepository(WorkoutMachineEntity), context);
  }

  async getAll(filter: StatusFilterInterface): Promise<WorkoutMachineEntity[]> {
    const cacheKey = 'workoutMachine:' + hashObject({ ...{ filter: filter || {} } });
    // const cached = await this.context.redis.get(cacheKey, { parse: true });
    // if (cached) {
    //   return cached;
    // }

    let query: SelectQueryBuilder<WorkoutMachineEntity> = this.repository.createQueryBuilder();
    if (filter != null && filter.status != null) {
      query.andWhere('status = :status');
      query.setParameters(filter);
    }
    const sortedQuery: SelectQueryBuilder<WorkoutMachineEntity> = this.sort(query, [{ field: 'name', order: 'ASC' }]);

    const res = await sortedQuery.getMany();
    // await this.context.redis.set(cacheKey, JSON.stringify(res), {
    //   ex: redisConfig.defaultLongExpiryTimeInSec,
    // });
    return res;
  }

  getByIds(ids: string[]) {
    if (ids == null || (ids != null && ids.length == 0)) {
      return [];
    }
    return this.repository.find({ where: { id: In(ids) } });
  }

  async getExistingWorkoutMachine(input: WorkoutMachineInputInterface): Promise<WorkoutMachineEntity | void> {
    return new Promise<WorkoutMachineEntity | void>(async (resolve, reject) => {
      if (input.id != null) {
        const workoutMachineWithId = await this.getById(input.id);
        if (workoutMachineWithId != null) {
          const workoutMachineWithName = await this.getOneByField('name', input.name);
          if (workoutMachineWithName != null && workoutMachineWithName.id != workoutMachineWithId.id) {
            reject(new Error(workoutMachineError.duplicatedName));
          } else {
            resolve(workoutMachineWithId);
          }
        }
      } else {
        resolve();
      }
    });
  }

  async save(input: WorkoutMachineInputInterface): Promise<WorkoutMachineResultInterface> {
    try {
      let workoutMachine = await this.getExistingWorkoutMachine(input);
      if (workoutMachine == null) {
        workoutMachine = new WorkoutMachineEntity();
        workoutMachine.createdBy = this.context.adminId;
      }
      workoutMachine.name = input.name;
      workoutMachine.icon = input.icon;
      workoutMachine.status = input.status;
      workoutMachine.lastUpdatedBy = this.context.adminId;

      await this.connection.manager.save(workoutMachine);

      //await this.context.redis.deletebyPattern(`${serviceName}:workoutMachine:*`);

      return { workoutMachine };
    } catch (error: any) {
      console.log(error);
      return { errors: [error.message] };
    }
  }
}
