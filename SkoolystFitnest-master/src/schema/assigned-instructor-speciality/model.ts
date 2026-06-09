// Models
import BaseModel from '../baseModel';
// Orm entities
import { AssignedInstructorSpeciality as AssignedInstructorSpecialityEntity } from '../../database/entity/AssignedInstructorSpeciality';

import { map, uniqBy, isEmpty, first } from 'lodash';

import { createLoaders } from './loaders';

export default class AssignedInstructorSpeciality extends BaseModel {
  repository: any;
  connection: any;
  loaders: any;
  constructor(connection: any, context: any) {
    super(connection, connection.getRepository(AssignedInstructorSpecialityEntity), context);
    this.loaders = createLoaders(this);
  }

  getSpecialitiesByInstructorId(roleId: string): any {
    if (!roleId) return null;
    return this.loaders.getSpecialitiesByInstructorId.load(roleId);
  }
}
