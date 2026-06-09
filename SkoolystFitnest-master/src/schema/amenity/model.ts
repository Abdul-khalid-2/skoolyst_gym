import BaseModel from '../baseModel';
import { SelectQueryBuilder, In } from 'typeorm';
import { Amenity as AmenityEntity } from '../../database/entity/Amenity';
import { amenityError } from './enum';
import { AmenityInputInterface } from './interfaces';
import { hashObject } from '../../shared/lib/util';
import { redis as redisConfig, serviceName } from './../../shared/config';

interface UpdatedAmenityInterFace extends AmenityInputInterface {
  createdById?: string;
  lastUpdatedById: string;
}

export default class Amenity extends BaseModel {
  repository: any;
  connection: any;
  constructor(connection: any, context: any) {
    super(connection, connection.getRepository(AmenityEntity), context);
  }

  resolveParamsToFilters(
    query: SelectQueryBuilder<AmenityEntity>,
    params: { searchText: string; status: string }
  ): SelectQueryBuilder<AmenityEntity> {
    const queryParams = params || {};

    if (queryParams.status) {
      query.andWhere('status = :status');
    }
    query.setParameters(queryParams);
    return query;
  }

  getByIds(ids: string[]) {
    if (!ids || (ids && ids.length === 0)) {
      return [];
    }
    return this.repository.find({ where: { id: In(ids) } });
  }

  async getAll(filter: any): Promise<object> {
    // const cacheKey = 'amenity:' + hashObject({ ...{ filter: filter || {} } });
    // const cached = await this.context.redis.get(cacheKey, { parse: true });
    // if (cached) {
    //   return cached;
    // }

    let query = this.repository.createQueryBuilder();
    // const filteredQuery = await addQueryBuilderFilters(this.context, query, filter, 'gym_id');
    // query = filteredQuery.query;
    // filter = filteredQuery.params;
    query = this.resolveParamsToFilters(query, filter);
    query = this.sort(query, [{ field: 'name', order: 'ASC' }]);

    const res = await query.getMany();

    // await this.context.redis.set(cacheKey, JSON.stringify(res), {
    //   ex: redisConfig.defaultLongExpiryTimeInSec,
    // });

    return res;
  }

  async gymAmenities(gymId: string): Promise<object> {
    const cacheKey = `amenity:${gymId}`;
    // const cached = await this.context.redis.get(cacheKey, { parse: true });
    // if (cached) {
    //   return cached;
    // }
    let res = [];
    const gym = await this.context.gym.getById(gymId);
    if (gym) {
      res = await this.context.gym.amenityDetailList(gym.amenities);
    }
    // await this.context.redis.set(cacheKey, JSON.stringify(res), {
    //   ex: redisConfig.defaultMediumExpiryTimeInSec,
    // });

    return res;
  }

  async saveValidate(input: any): Promise<{ errors: string[]; data: { existingEntity: any }; message?: string }> {
    const errors = [];
    let message = '';
    const data = { existingEntity: await this.getById(input.id) };

    const checkId = await this.getOneByField('name', input.name);
    if (input.id && !data.existingEntity) {
      errors.push(amenityError.INVALID_ID);
      message = 'The provided id is invalid!';
    }

    if (checkId && checkId?.id !== input.id) {
      errors.push(amenityError.DUPLICATE_NAME);
      message = 'Another amenity with the same exists!';
    }

    return { errors, data, message };
  }

  async save(input: AmenityInputInterface): Promise<{
    amenity?: AmenityInputInterface | undefined;
    errors: string[];
    errorMessage?: string;
  }> {
    try {
      const { data, errors, message } = await this.saveValidate(input);
      if (errors.length > 0) {
        return { errors, errorMessage: message };
      }

      const { existingEntity } = data;

      // Save language
      let amenity: UpdatedAmenityInterFace;
      if (!existingEntity) {
        // Creating new one
        amenity = new AmenityEntity();
        amenity.createdById = this.context.adminId;
      } else {
        // Updating
        amenity = existingEntity;
      }

      amenity.name = input.name;
      amenity.icon = input.icon;
      amenity.status = input.status;

      amenity.lastUpdatedById = this.context.adminId;

      await this.connection.manager.save(amenity);

      //await this.context.redis.deletebyPattern(`${serviceName}:amenity:*`);

      return { amenity, errors };
    } catch (error: any) {
      console.log(error);
      return { errors: [error.message] };
    }
  }
}
