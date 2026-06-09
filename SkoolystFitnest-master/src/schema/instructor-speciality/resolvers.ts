import { InstructorSpeciality } from '../../database/entity/InstructorSpeciality';
import { FilterInterface } from './enum';
import { InstructorSpecialityInputInterface } from './interfaces';
// Provide resolver functions for your schema fields
export const resolvers = {
  /**
   * Queries Resolvers
   */
  Query: {
    instructorSpecialities(
      _: any,
      { filter }: { filter: FilterInterface },
      context: { instructorSpeciality: { getAll(filter: FilterInterface): InstructorSpeciality[] } }
    ): InstructorSpeciality[] | undefined {
      return context.instructorSpeciality.getAll(filter);
    },
    instructorGalleryCategories(root: any, { params }: any, context: any) {
      return context.instructorSpeciality.instructorGalleryCategories(params);
    },
  },
  /**
   * Mutations Resolvers
   */
  Mutation: {
    instructorSpecialityUpsert(
      _: any,
      { input }: { input: InstructorSpecialityInputInterface },
      context: { instructorSpeciality: { save(input: InstructorSpecialityInputInterface): InstructorSpeciality } }
    ): InstructorSpeciality | undefined {
      return context.instructorSpeciality.save(input);
    },
  },
};
