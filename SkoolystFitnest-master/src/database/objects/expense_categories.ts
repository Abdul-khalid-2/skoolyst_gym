import {v4 as uuidv4} from "uuid";

interface ExpenseCategorySeedInput {
    expenseCategoryRentLease:any
    expenseCategoryUtilities:any
    expenseCategoryEquipment:any
    expenseCategoryStaffing:any
    expenseCategoryMarketing:any
    expenseCategoryAdministrative:any
    expenseCategoryFoods:any
}

export const expenseCategories = (input:ExpenseCategorySeedInput) => [

    /**
    * Rent/Lease category
    * */
    {
        id: input.expenseCategoryRentLease,
        name: 'Rent/Lease',
    },
    {
        id: uuidv4(),
        name: 'Monthly Rent',
        parentId: input.expenseCategoryRentLease,
    },
    {
        id: uuidv4(),
        name: 'Property Tax',
        parentId: input.expenseCategoryRentLease,
    },
    {
        id: uuidv4(),
        name: 'Insurance',
        parentId: input.expenseCategoryRentLease,
    },

    /**
    * Utilities
    * */
    {
        id: input.expenseCategoryUtilities,
        name: 'Utilities',
    },
    {
        id: uuidv4(),
        name: 'Electricity',
        parentId: input.expenseCategoryUtilities,
    },
    {
        id: uuidv4(),
        name: 'Water',
        parentId: input.expenseCategoryUtilities,
    },
    {
        id: uuidv4(),
        name: 'Gas',
        parentId: input.expenseCategoryUtilities,
    },
    {
        id: uuidv4(),
        name: 'Fuel',
        parentId: input.expenseCategoryUtilities,
    },
    {
        id: uuidv4(),
        name: 'Internet',
        parentId: input.expenseCategoryUtilities,
    },

    /**
    * Equipments
    * */
    {
        id: input.expenseCategoryEquipment,
        name: 'Equipment',
    },
    {
        id: uuidv4(),
        name: 'Purchase',
        parentId: input.expenseCategoryEquipment,
    },
    {
        id: uuidv4(),
        name: 'Maintenance',
        parentId: input.expenseCategoryEquipment,
    },
    {
        id: uuidv4(),
        name: 'Repair',
        parentId: input.expenseCategoryEquipment,
    },

    /**
    * Staffing
    * */
    {
        id: input.expenseCategoryStaffing,
        name: 'Staffing'
    },
    {
        id: uuidv4(),
        name: 'Salaries',
        parentId: input.expenseCategoryStaffing
    },
    {
        id: uuidv4(),
        name: 'Benefits',
        parentId: input.expenseCategoryStaffing
    },
    {
        id: uuidv4(),
        name: 'Training',
        parentId: input.expenseCategoryStaffing
    },

    /**
    * Marketing
    * */
    {
        id: input.expenseCategoryMarketing,
        name: 'Marketing'
    },
    {
        id: uuidv4(),
        name: 'Advertising',
        parentId: input.expenseCategoryMarketing
    },
    {
        id: uuidv4(),
        name: 'Social Media',
        parentId: input.expenseCategoryMarketing
    },
    {
        id: uuidv4(),
        name: 'Events',
        parentId: input.expenseCategoryMarketing
    },

    /**
    * Administration
    * */
    {
        id: input.expenseCategoryAdministrative,
        name: 'Administration'
    },
    {
        id: uuidv4(),
        name: 'Software',
        parentId: input.expenseCategoryAdministrative
    },
    {
        id: uuidv4(),
        name: 'CCTV Camera',
        parentId: input.expenseCategoryAdministrative
    },
    {
        id: uuidv4(),
        name: 'Office Supplies',
        parentId: input.expenseCategoryAdministrative
    },

    /**
     * Foods & Beverages
     * */
    {
        id: input.expenseCategoryFoods,
        name: 'Foods/Beverages'
    },
    {
        id: uuidv4(),
        name: 'Protein Powder',
        parentId: input.expenseCategoryFoods
    },
    {
        id: uuidv4(),
        name: 'Tea/Coffee',
        parentId: input.expenseCategoryFoods
    },
    {
        id: uuidv4(),
        name: 'Drinking Water',
        parentId: input.expenseCategoryFoods
    },
]