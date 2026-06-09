import 'reflect-metadata';
import { Status } from "../entity/root/enums";

interface BrandSeedInput {
    defaultBrandId1:any
    defaultBrandId2:any
    defaultAdminId:any
    defaultCountryId:any
    defaultAppId1:any
}

export const brands = (input:BrandSeedInput) => [
    {
        id: input.defaultBrandId1,
        name: 'Studio Fitness',
        email: 'studiofitness@email.com',
        logo: 'https://via.placeholder.com/500',
        legalName: 'Studio Fitness',
        phoneCode: '92',
        phoneNumber: '3322278636',
        countryId: input.defaultCountryId,
        appId: input.defaultAppId1,
        status: Status.ACTIVE,
        createdById: input.defaultAdminId
    },
    {
        id: input.defaultBrandId2,
        name: 'Fitness Emporium',
        email: 'fitnessemporium@email.com',
        logo: 'https://via.placeholder.com/500',
        legalName: 'Fitness Emporium',
        phoneCode: '92',
        phoneNumber: '3322278636',
        countryId: input.defaultCountryId,
        appId: input.defaultAppId1,
        status: Status.ACTIVE,
        createdById: input.defaultAdminId
    },
];