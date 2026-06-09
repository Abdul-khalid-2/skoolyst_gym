import { v4 as uuidv4 } from 'uuid';

interface ServiceCategorySeedInput {
    defaultServiceCategoryId:string
}

export const serviceCategories = (input:ServiceCategorySeedInput) => [
    {
        id: input.defaultServiceCategoryId,
        name: "General"
    },
    {
        id: uuidv4(),
        name: "MMA & PT"
    },
    {
        id: uuidv4(),
        name: "Hybrid"
    },
    {
        id: uuidv4(),
        name: "EMS"
    },
    {
        id: uuidv4(),
        name: "Aqua Sport"
    },
    {
        id: uuidv4(),
        name: "Cycling Cardio"
    },
    {
        id: uuidv4(),
        name: "Aqua"
    },
    {
        id: uuidv4(),
        name: "Low-impact Conditioning Class"
    },
    {
        id: uuidv4(),
        name: "Cardio"
    },
    {
        id: uuidv4(),
        name: "Functional Training"
    },
    {
        id: uuidv4(),
        name: "Boxing"
    },
    {
        id: uuidv4(),
        name: "MMA"
    },
    {
        id: uuidv4(),
        name: "Kids"
    },
    {
        id: uuidv4(),
        name: "Fitness"
    },
    {
        id: uuidv4(),
        name: "Dance"
    },
    {
        id: uuidv4(),
        name: "Mixed Martial Arts"
    },
    {
        id: uuidv4(),
        name: "HIIT"
    },
    {
        id: uuidv4(),
        name: "Weight Training"
    },
    {
        id: uuidv4(),
        name: "Yoga"
    },
    {
        id: uuidv4(),
        name: "Swimming"
    },
    {
        id: uuidv4(),
        name: "KickBoxing"
    }
]