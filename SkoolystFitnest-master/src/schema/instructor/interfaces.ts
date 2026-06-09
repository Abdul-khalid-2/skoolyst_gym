// the interface used while sending email to a Instructor
import {GenderType} from "../../database/entity/root/enums";

export interface IInstructorEmailInput {
  email: string;
  password: string;
  userId: string;
  firstName: string;
  lastName: string;
  gymName: string;
  gymId: string;
  phoneNumber?: string;
}

export interface IImportInstructorInput {
  fileURL: string;
  configs: IImportInstructorConfigInput;
  gymId?: string;
  brandId?: string;
  overrideIfExists?: boolean;
}

export interface IImportInstructorConfigInput {
  iHeaderRow: number;
}

export interface IImportInstructorPayload {
  status: boolean;
  errorMessage?: string;
  errors?: [
    {
      line: number;
      name: string;
      errorMessage: string;
      errorCode: string;
    }
  ];
}

export interface IInstructorInput {
  gymName: string;
  firstName: string;
  lastName: string;
  description?: string;
  email: string;
  contactNumber: string;
  gender: GenderType;
  status: string;
  photo: string;
  coverPhoto: string;
  perSessionAmount: number;
  serviceRange: number;
  privateCoach: boolean;
  latitude: string;
  longitude: string;
  specialities: string;
  services: string;
  certificates: string;
  facebook?: string;
  instagram?: string;
  twitter?: string;
  sessions: {
    day: number;
    openTime: string;
    duration: number;
  }[];
}

export interface IInstructorImportRow {
  gymName: string;
  firstName: string;
  lastName: string;
  description?: string;
  email: string;
  contactNumber: string;
  gender: GenderType;
  status: string;
  photo: string;
  coverPhoto: string;
  perSessionAmount: number;
  serviceRange: number;
  latitude: string;
  longitude: string;
  specialities: string;
  services: string;
  privateCoach: string;
  certificates: string;
  facebook?: string;
  instagram?: string;
  twitter?: string;
  day_1?: string;
  starts_at_1?: string;
  duration_1?: number;
  day_2?: string;
  starts_at_2?: string;
  duration_2?: number;
  day_3?: string;
  starts_at_3?: string;
  duration_3?: number;
  day_4?: string;
  starts_at_4?: string;
  duration_4?: number;
  day_5?: string;
  starts_at_5?: string;
  duration_5?: number;
  day_6?: string;
  starts_at_6?: string;
  duration_6?: number;
  day_7?: string;
  starts_at_7?: string;
  duration_7?: number;
  day_8?: string;
  starts_at_8?: string;
  duration_8?: number;
  day_9?: string;
  starts_at_9?: string;
  duration_9?: number;
  day_10?: string;
  starts_at_10?: string;
  duration_10?: number;
  day_11?: string;
  starts_at_11?: string;
  duration_11?: number;
  day_12?: string;
  starts_at_12?: string;
  duration_12?: number;
  day_13?: string;
  starts_at_13?: string;
  duration_13?: number;
  day_14?: string;
  starts_at_14?: string;
  duration_14?: number;
  day_15?: string;
  starts_at_15?: string;
  duration_15?: number;
}

export interface InstructorFilter {
    searchText?: string;
    status?: string;
    gender?: string;
    brandId?: string;
    gymId?: string;
    privateCoach?: boolean;
}