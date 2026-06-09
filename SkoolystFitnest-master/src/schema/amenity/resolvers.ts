import { Amenity } from '../../database/entity/Amenity';
import { FilterInterface } from '../../interfaces/index';
import { AmenityInputInterface } from './interfaces';
// Provide resolver functions for your schema fields
export const resolvers = {
  Amenity: {
    isNotIncludeToPrice(root: any, args: any, context: any) {
      return false;
    },
  },
  /**
   * Queries Resolvers
   */
  Query: {
    /**
     * amenities(filter: AmenityFilter): [Amenity!]
     */
    amenities(
      _: any,
      { filter }: { filter: FilterInterface },
      context: { amenity: { getAll(filter: FilterInterface): Amenity[] } }
    ): Amenity[] | undefined {
      return context.amenity.getAll(filter);
    },
    /**
     * gymAmenities(gymId: ID!): [Amenity!]
     */
    gymAmenities(
      _: any,
      { gymId }: { gymId: String },
      context: { amenity: { gymAmenities(gymId: String): Amenity[] } }
    ): Amenity[] | undefined {
      return context.amenity.gymAmenities(gymId);
    },
  },
  /**
   * Mutations Resolvers
   */
  Mutation: {
    /**
     * amenityUpsert(input: LanguageInput!): SaveLanguagePayload
     */
    amenityUpsert(
      _: any,
      { input }: { input: AmenityInputInterface },
      context: { amenity: { save(input: AmenityInputInterface): Amenity } }
    ): any {
      return context.amenity.save(input);
    },
  },
};
