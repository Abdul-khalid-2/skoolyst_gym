import { v4 as uuidv4 } from 'uuid';

interface GymClassCategorySeedInput {
    defaultGymClassCategoryId1: any
    defaultGymClassCategoryId2: any
}

export const gymClassCategories = (input: GymClassCategorySeedInput) => [
    {
        id: input.defaultGymClassCategoryId1,
        name: "Adult Class Schedule"
    },
    {
        id: input.defaultGymClassCategoryId2,
        name: "Aqua"
    },
    {
        id: uuidv4(),
        name: "Aqua Aerobics"
    },
    {
        id: uuidv4(),
        name: "Aqua Sport"
    },
    {
        id: uuidv4(),
        name: "Boxing"
    },
    {
        id: uuidv4(),
        name: "Calisthenics"
    },
    {
        id: uuidv4(),
        name: "Cardio"
    },
    {
        id: uuidv4(),
        name: "Core"
    },
    {
        id: uuidv4(),
        name: "Crossfit"
    },
    {
        id: uuidv4(),
        name: "Cycling Cardio"
    },
    {
        id: uuidv4(),
        name: "Dance"
    },
    {
        id: uuidv4(),
        name: "Endurance "
    },
    {
        id: uuidv4(),
        name: "Fight "
    },
    {
        id: uuidv4(),
        name: "Fitness"
    },
    {
        id: uuidv4(),
        name: "Full Body"
    },
    {
        id: uuidv4(),
        name: "Functional"
    },
    {
        id: uuidv4(),
        name: "Functional Training"
    },
    {
        id: uuidv4(),
        name: "General"
    },
    {
        id: uuidv4(),
        name: "Group Exercise Studio"
    },
    {
        id: uuidv4(),
        name: "High Intensity Training"
    },
    {
        id: uuidv4(),
        name: "Holistic "
    },
    {
        id: uuidv4(),
        name: "KickBoxing"
    },
    {
        id: uuidv4(),
        name: "Kids Category"
    },
    {
        id: uuidv4(),
        name: "Ladies"
    },
    {
        id: uuidv4(),
        name: "Low-impact Conditioning Class"
    },
    {
        id: uuidv4(),
        name: "Mobility "
    },
    {
        id: uuidv4(),
        name: "Self- Defence "
    },
    {
        id: uuidv4(),
        name: "Spinning"
    },
    {
        id: uuidv4(),
        name: "Sport"
    },
    {
        id: uuidv4(),
        name: "Strength"
    },
    {
        id: uuidv4(),
        name: "Yoga"
    },
    {
        id: uuidv4(),
        name: "Youth Class Schedule"
    }
]