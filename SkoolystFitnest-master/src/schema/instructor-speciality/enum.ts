export const instructorSpecialityError = {
  DUPLICATE_NAME: 'DUPLICATE_NAME',
  INVALID_ID: 'INVALID_ID',
};

export interface StatusFilterInterface {
  status: string;
}

export interface FilterInterface {
  status: string;
  type: string;
  searchText: string;
}

export interface PagingInterface {
  limit: number;
  page: number;
}
