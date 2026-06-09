import { Status } from '../entity/root/enums';

export const gymStudios = (defaultAdminId: any, gyms: any, defaultGymStudioId1:any) => [
    {
        id: defaultGymStudioId1,
        gymId: gyms[0].id,
        name: 'Studio Fitness Studio',
        status: Status.ACTIVE,
        spots: 20,
        createdById: defaultAdminId,
        lastUpdatedById: defaultAdminId,
    },
    {
        id: '73d72a2d-0da3-502f-8ee9-a7a429211d11',
        gymId: gyms[1].id,
        name: 'Balanced Lifestyle Studio',
        status: Status.ACTIVE,
        spots: 20,
        createdById: defaultAdminId,
        lastUpdatedById: defaultAdminId,
    },
    {
        id: '73d72a2d-0da3-502f-8ee9-a7a429211d12',
        gymId: gyms[2].id,
        name: 'Fitness Emporium Studio',
        status: Status.ACTIVE,
        spots: 20,
        createdById: defaultAdminId,
        lastUpdatedById: defaultAdminId,
    },
    {
        id: '73d72a2d-0da3-502f-8ee9-a7a429211d13',
        gymId: gyms[3].id,
        name: 'Body Image Studio',
        status: Status.ACTIVE,
        spots: 20,
        createdById: defaultAdminId,
        lastUpdatedById: defaultAdminId,
    },
];
