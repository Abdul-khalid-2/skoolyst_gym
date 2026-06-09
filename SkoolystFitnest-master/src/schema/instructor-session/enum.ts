export const InstructorSessionErrors = {
  INVALID_ID: 'INVALID_ID',
  INVALID_INSTRUCTORINVALID_INSTRUCTOR: 'INVALID_INSTRUCTOR',
  INVALID_DAY: 'INVALID_DAY',
};

export enum PrivateCoachSessionStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  CANCELED = "CANCELED",
  DELETED = "DELETED",
  INIT = "INIT"
}

export declare enum InstructorSessionEventType {
  STARTED = "STARTED",
  STOPPED = "STOPPED",
  CANCELED = "CANCELED",
  ENDED = "ENDED",
  MISSED = "MISSED",
  ACTIVE = "ACTIVE"
}