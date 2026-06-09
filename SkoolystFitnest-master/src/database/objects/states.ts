interface StateSeedInput {
    defaultCountryId: string
    defaultStateId: string
    defaultUSCountryId: string
}

export const states = (input:StateSeedInput):object => [
    {
        id: input.defaultStateId,
        name: "Sindh",
        iso2: "SD",
        countryId: input.defaultCountryId,
        countryCode: "PK",
        fipsCode: "05",
        latitude: "25.89430180",
        longitude: "68.52471490"
    },
    {
        id: "3c377579-7c95-11ef-a70e-3003c86aecac",
        name: "New York",
        iso2: "NY",
        countryId: input.defaultUSCountryId,
        countryCode: "US",
        fipsCode: "36",
        latitude: "40.71277530",
        longitude: "-74.00597280"
    },
    {
        id: "3c376b9d-7c95-11ef-a70e-3003c86aecac",
        name: "Texas",
        iso2: "TX",
        countryId: input.defaultUSCountryId,
        countryCode: "US",
        fipsCode: "48",
        latitude: "31.96859880",
        longitude: "-99.90181310"
    },
    {
        id: "3c376fb6-7c95-11ef-a70e-3003c86aecac",
        name: "Michigan",
        iso2: "MI",
        countryId: input.defaultUSCountryId,
        countryCode: "US",
        fipsCode: "26",
        latitude: "44.31484430",
        longitude: "-85.60236430"
    },
]