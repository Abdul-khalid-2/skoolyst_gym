import 'reflect-metadata';
import {TaxMode, Status} from "../entity/root/enums";
interface GymInputInterface {
    defaultAdminId:string
    defaultCountryId:string
    defaultCityId:string
    defaultBrandId1:string
    defaultBrandId2:string
    defaultGymId1:string
    defaultGymId2:string
    defaultGymId3:string
    defaultGymId4:string
}

export const gyms = (input:GymInputInterface) => [
    {
        id: input.defaultGymId1,
        name: 'Studio Fitness Gym',
        email: 'studiofitness@yopmail.com',
        prefix: 'STF',
        brandId: input.defaultBrandId1,
        images: ['https://via.placeholder.com/500'],
        legalName: 'Studio Fitness Gym',
        phoneCode: '92',
        phoneNumber: '3322278636',
        countryId: input.defaultCountryId,
        street: 'Rashid Minhas',
        unitNumber: 'R45',
        cityId: input.defaultCityId,
        zipCode: '75300',
        stateId: 'f0d5298b-449e-4ce5-9e51-312e6fac8671',
        taxMode: TaxMode.EXCLUSIVE,
        status: Status.ACTIVE,
        amenities: [
            {"id": "c7c39ee2-fa80-4a37-824b-a48689767f66", "isInclude": false},
            {"id": "de38d1df-83a7-42e8-8c1f-81eba650470d", "isInclude": false},
            {"id": "9eb554f6-68e0-4e98-80bf-c71a7bf14cac", "isInclude": false}
        ],
        workoutMachines: ['c7c39ee2-fa80-4a37-824b-a48689767f62', 'a67312f9-3b72-4b18-9f95-5c5f982319b2', 'de38d1df-83a7-42e8-8c1f-81eba6504702'],
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
    {
        id: input.defaultGymId2,
        name: 'Balanced Lifestyle',
        email: 'balancedlifestyle@yopmail.com',
        prefix: 'BNL',
        brandId: input.defaultBrandId1,
        images: ['https://via.placeholder.com/500'],
        legalName: 'Balanced Lifestyle',
        phoneCode: '92',
        phoneNumber: '3322278636',
        countryId: input.defaultCountryId,
        street: 'Rashid Minhas',
        unitNumber: 'R45',
        cityId: input.defaultCityId,
        zipCode: '75300',
        stateId: 'f0d5298b-449e-4ce5-9e51-312e6fac8671',
        taxMode: TaxMode.EXCLUSIVE,
        status: Status.ACTIVE,
        amenities: [
            {"id": "c7c39ee2-fa80-4a37-824b-a48689767f66", "isInclude": false},
            {"id": "a67312f9-3b72-4b18-9f95-5c5f982319b1", "isInclude": false},
            {"id": "9eb554f6-68e0-4e98-80bf-c71a7bf14cac", "isInclude": false}
        ],
        workoutMachines: ['c7c39ee2-fa80-4a37-824b-a48689767f62', 'a67312f9-3b72-4b18-9f95-5c5f982319b2', 'de38d1df-83a7-42e8-8c1f-81eba6504702'],
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
    {
        id: input.defaultGymId3,
        name: 'Fitness Emporium Gym',
        email: 'fitnessemporieum@yopmail.com',
        prefix: 'FTE',
        brandId: input.defaultBrandId2,
        images: ['https://via.placeholder.com/500'],
        legalName: 'Fitness Emporium Gym',
        phoneCode: '92',
        phoneNumber: '3322278636',
        countryId: input.defaultCountryId,
        street: 'Rashid Minhas',
        unitNumber: 'R45',
        cityId: input.defaultCityId,
        zipCode: '75300',
        stateId: 'f0d5298b-449e-4ce5-9e51-312e6fac8671',
        taxMode: TaxMode.INCLUSIVE,
        status: Status.ACTIVE,
        amenities: [
            {"id": "c7c39ee2-fa80-4a37-824b-a48689767f66", "isInclude": false},
            {"id": "a67312f9-3b72-4b18-9f95-5c5f982319b1", "isInclude": false},
            {"id": "9eb554f6-68e0-4e98-80bf-c71a7bf14cac", "isInclude": false}
        ],
        workoutMachines: ['c7c39ee2-fa80-4a37-824b-a48689767f62', 'a67312f9-3b72-4b18-9f95-5c5f982319b2', 'de38d1df-83a7-42e8-8c1f-81eba6504702'],
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
    {
        id: input.defaultGymId4,
        name: 'Body Image Gym',
        email: 'bodyimagegym@yopmail.com',
        prefix: 'BDI',
        brandId: input.defaultBrandId2,
        images: ['https://via.placeholder.com/500'],
        legalName: 'Body Image Gym',
        phoneCode: '92',
        phoneNumber: '3322278636',
        countryId: input.defaultCountryId,
        street: 'Rashid Minhas',
        unitNumber: 'R45',
        cityId: input.defaultCityId,
        zipCode: '75300',
        stateId: 'f0d5298b-449e-4ce5-9e51-312e6fac8671',
        taxMode: TaxMode.INCLUSIVE,
        status: Status.ACTIVE,
        amenities: [
            {"id": "c7c39ee2-fa80-4a37-824b-a48689767f66", "isInclude": false},
            {"id": "a67312f9-3b72-4b18-9f95-5c5f982319b1", "isInclude": false},
            {"id": "9eb554f6-68e0-4e98-80bf-c71a7bf14cac", "isInclude": false}
        ],
        workoutMachines: ['c7c39ee2-fa80-4a37-824b-a48689767f62', 'a67312f9-3b72-4b18-9f95-5c5f982319b2', 'de38d1df-83a7-42e8-8c1f-81eba6504702'],
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
];