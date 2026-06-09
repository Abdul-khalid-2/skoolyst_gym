interface CitySeedInput {
    defaultCountryId: string
    defaultStateId: string
    defaultCityId: string
    defaultUSCountryId: string
}

export const cities = (input:CitySeedInput): object => [
    {
        id: input.defaultCityId,
        name: "Karachi",
        countryId: input.defaultCountryId,
        stateId: input.defaultStateId,
        stateCode: "SD",
        countryCode: "PK",
        latitude: "24.86080000",
        longitude: "67.01040000"
    },
    {
        id: "e6bbcd74-7c04-11ef-941e-3003c86aecac",
        name: "Plano",
        stateId: "3c376b9d-7c95-11ef-a70e-3003c86aecac",
        stateCode: "TX",
        countryId: input.defaultUSCountryId,
        countryCode: "US",
        latitude: "33.01984000",
        longitude: "-96.69889000"
    },
    {
        id: "e6a553a6-7c04-11ef-941e-3003c86aecac",
        name: "Chicago",
        stateId: "3c376f52-7c95-11ef-a70e-3003c86aecac",
        stateCode: "IL",
        countryId: input.defaultUSCountryId,
        countryCode: "US",
        latitude: "41.85003000",
        longitude: "-87.65005000"
    },
    {
        id: "e6b6ddcf-7c04-11ef-941e-3003c86aecac",
        name: "Los Angeles",
        stateId: "3c376d79-7c95-11ef-a70e-3003c86aecac",
        stateCode: "CA",
        countryId: input.defaultUSCountryId,
        countryCode: "US",
        latitude: "34.05223000",
        longitude: "-118.24368000"
    },
]