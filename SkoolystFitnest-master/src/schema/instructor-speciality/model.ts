import BaseModel from '../baseModel';
import camalCaseKeys from 'camelcase-keys';
import {SelectQueryBuilder, In, Raw} from 'typeorm';
import {InstructorSpeciality as InstructorSpecialityEntity} from '../../database/entity/InstructorSpeciality';
import {instructorSpecialityError, FilterInterface} from './enum';
import {InstructorSpecialityInputInterface} from './interfaces';

export default class InstructorSpeciality extends BaseModel {
    repository: any;
    connection: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(InstructorSpecialityEntity), context);
    }

    resolveParamsToFilters(
        query: SelectQueryBuilder<InstructorSpecialityEntity>,
        params: { searchText: string; status: string; type: string }
    ): SelectQueryBuilder<InstructorSpecialityEntity> {
        const queryParams = params || {};

        if (queryParams.status) {
            query.andWhere('status = :status');
        }

        if (queryParams.type) {
            query.andWhere('type = :type');
        }
        query.setParameters(queryParams);
        return query;
    }

    getByIds(ids: string[]) {
        if (!ids || (ids && ids.length === 0)) {
            return [];
        }
        return this.repository.find({where: {id: In(ids)}});
    }

    getByName(name: string) {
        return name ? this.repository.findOne({
            where: {name: Raw((alias) => `LOWER(${alias}) = '${name.toLowerCase()}'`)},
        }) : null;
    }


    async getAll(filter: FilterInterface): Promise<object> {
        let query = this.repository.createQueryBuilder();
        query = this.resolveParamsToFilters(query, filter);
        query = this.sort(query, [{field: 'name', order: 'ASC'}]);

        return query.getMany();
    }

    async instructorGalleryCategories(params: any) {
        const list = camalCaseKeys(
            await this.connection.manager.query(
                `
        select  isp.id, isp.name, isp.icon, count(ig.*) as subtitle
        from instructor_specialities isp 
        left join instructor_gallery ig on ig.category_id = isp.id and ig.instructor_id = $1 and ig.status = 'ACTIVE'
        and  isp.status = 'ACTIVE' 
        and  isp.type = 'GALLERY_TYPE' 
        group  by isp.id, isp.name
        order by subtitle desc 
        limit $2;

      `,
                [params.instructorId, params.limit]
            )
        );

        return {list};
    }

    async saveValidate(input: any): Promise<{ errors: string[]; data: { existingEntity: any } }> {
        const errors = [];
        const data = {existingEntity: await this.getById(input.id)};

        // const checkId = await this.getOneByField('name', input.name);
        if (input.id && !data.existingEntity) {
            errors.push(instructorSpecialityError.INVALID_ID);
        }

        // if (checkId && checkId?.id !== input.id) {
        //   errors.push(instructorSpecialityError.DUPLICATE_NAME);
        // }

        return {errors, data};
    }

    async save(input: InstructorSpecialityInputInterface): Promise<{
        instructorSpeciality?: InstructorSpecialityInputInterface | undefined;
        errors: string[];
    }> {
        try {
            const {data, errors} = await this.saveValidate(input);
            if (errors.length > 0) {
                return {errors};
            }

            const {existingEntity} = data;

            // Save language
            let instructorSpeciality;
            if (!existingEntity) {
                // Creating new one
                instructorSpeciality = new InstructorSpecialityEntity();
                instructorSpeciality.createdBy = this.context.adminId;
            } else {
                // Updating
                instructorSpeciality = existingEntity;
            }

            instructorSpeciality.name = input.name;
            instructorSpeciality.icon = input.icon;
            instructorSpeciality.status = input.status;
            instructorSpeciality.type = input.type;

            instructorSpeciality.lastUpdatedBy = this.context.adminId;

            await this.connection.manager.save(instructorSpeciality);
            return {instructorSpeciality, errors};
        } catch (error: any) {
            console.log(error);
            return {errors: [error.message]};
        }
    }
}
