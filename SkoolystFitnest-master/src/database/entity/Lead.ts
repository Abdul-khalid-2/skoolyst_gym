import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { Length } from 'class-validator';
import { WorkStatus,  LeadType,  LeadStatus,  LeadSource,  CustomerGenderType,  Status, LeadSubStatus, LeadReferralStatus } from './root/enums';
import { LeadCall } from './LeadCall';
import { LeadCompany } from './LeadCompany';
import { LeadAppointment } from './LeadAppointment';
import { LeadNote } from './LeadNote';
import { LeadTask } from './LeadTask';
import { LeadNotification } from './LeadNotification';
import { Country } from './Country';
import { City } from './City';
import { LeadEmail } from './LeadEmail';
import {Gym} from "./Gym";
import {Admin} from "./Admin";

@Entity({ name: 'leads' })
export class Lead extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'first_name' })
    @Length(1, 150)
    firstName!: string;

    @Column({ name: 'middle_name', nullable: true })
    middleName?: string;

    @Column({ name: 'last_name', nullable: true })
    lastName?: string;

    @JoinColumn({ name: 'gym_id' })
    @Column({ name: 'gym_id', nullable: true })
    gymId?: string;

    @JoinColumn({ name: 'customer_id' })
    @Column({ name: 'customer_id', nullable: true })
    customerId?: string;

    @Column({ nullable: true })
    @Index()
    email?: string;

    @Column({ name: 'phone_code', nullable: true })
    phoneCode: string;

    @Column({ name: 'phone_number', nullable: true })
    phoneNumber: string;

    @Column({ name: 'is_email_verified', default: false })
    isEmailVerified!: boolean;

    @Column({name: 'is_phone_verified', default: false})
    isPhoneVerified!: boolean;

    @Column({
        name: 'status',
        type: 'enum',
        enum: Status,
        default: Status.ACTIVE,
    })
    status!: Status;

    @Column({
        name: 'gender',
        type: 'enum',
        enum: CustomerGenderType,
        nullable: true,
    })
    gender!: CustomerGenderType;

    @Column({ name: 'photo', nullable: true })
    photo?: string;

    @Column('date', { name: 'dob', nullable: true })
    dob?: Date;

    @Column({ name: 'address', nullable: true })
    address?: string;

    @Column({ name: 'city_id', nullable: true })
    cityId?: string;

    @Column({name: 'state_id', nullable: true})
    stateId!: string;

    @Column({ name: 'country_id', nullable: true })
    countryId?: string;

    @Column({ name: 'is_parent', default: true })
    isParent!: boolean;

    @JoinColumn({ name: 'lead_id' })
    @Column({ name: 'lead_id', nullable: true })
    leadId?: string;

    @Column({ name: 'external_id', nullable: true })
    externalId?: string;

    @Column({ name: 'batch_no', nullable: true })
    batchNo?: string;

    @JoinColumn({ name: 'company_id' })
    @Column('uuid', { name: 'company_id', nullable: true })
    @Index()
    companyId?: string;

    @Column({ name: 'parq_health', type: 'jsonb', nullable: true, default: [] })
    parqHealth?: object;

    @Column({ name: 'gfp_health', type: 'jsonb', nullable: true, default: [] })
    gfpHealth?: object;

    @Column('uuid', { name: 'created_by_id', nullable: true })
    @Index()
    createdById?: string;

    @Column('uuid', { name: 'last_updated_by_id', nullable: true })
    @Index()
    lastUpdatedById?: string;

    @Column({
        name: 'lead_status',
        type: 'enum',
        enum: LeadStatus,
        nullable: true,
    })
    leadStatus?: LeadStatus;

    @Column({ name: 'source', nullable: true })
    source?: LeadSource;

    @Column({
        name: 'lead_type',
        type: 'enum',
        enum: LeadType,
        nullable: true,
    })
    leadType?: LeadType;

    @Column({
        name: 'lead_sub_status',
        type: 'enum',
        enum: LeadSubStatus,
        nullable: true,
        default: null
    })
    leadSubStatus?: LeadSubStatus;

    @Column({
        name: 'lead_referral_status',
        type: 'enum',
        enum: LeadReferralStatus,
        nullable: true,
        default: null
    })
    leadReferralStatus?: LeadReferralStatus;

    @Column({
        type: 'timestamptz',
        name: 'lead_status_updated_at',
        default: () => 'CURRENT_TIMESTAMP(6)',
        nullable: false,
    })
    leadStatusUpdatedAt!: Date;

    @Column({
        name: 'work_status',
        type: 'enum',
        enum: WorkStatus,
        nullable: true,
    })
    workStatus?: WorkStatus;

    @Column({ name: 'job_title', nullable: true })
    jobTitle?: string;

    @Column({ name: 'marketing_consent_sms', default: false })
    marketingConsentSms!: boolean;

    @Column({ name: 'marketing_consent_email', default: false })
    marketingConsentEmail!: boolean;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    /**
     * DB last update time.
     */
    @UpdateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        onUpdate: 'CURRENT_TIMESTAMP(6)',
        name: 'updated_at',
    })
    updatedAt!: Date;

    @Column({ name: 'otp', nullable: true })
    otp?: string;

    @Column({ type: 'timestamptz',name: 'last_otp_creation_datetime', nullable: true })
    lastOtpCreation?: Date;

    @Column({ name: 'otp_count', nullable: true })
    otpCount?: Number;

    @Column({ name: 'external_due_amount', nullable: true })
    externalDueAmount?: Number;

    @Column({ name: 'external_paid_amount', nullable: true })
    externalPaidAmount?: Number;

    @Column({ name: 'external_membership_code', nullable: true })
    externalMembershipCode?: string;

    @Column({name: 'is_class_booking_blocked', default: false})
    isClassBookingBlocked?: boolean;

    @Column({name: 'first_signup', default: false})
    firstSignup?: boolean;

    @Column({name: 'referred_by_id', nullable: true})
    referredById?: string;

    @Column({name: 'referred_by_name', nullable: true})
    referredByName?: string;

    @Column({
        name: 'date_of_class_block',
        type: 'timestamptz',
        nullable: true,
    })
    dateOfClassBlock?: Date;

    @Column({
        name: 'date_of_last_class_unblocked',
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        nullable: false,
    })
    dateOfLastClassUnblocked?: Date;

    @Column({name: 'marked_as_delete', default: false})
    markedAsDelete?: boolean;

    @Column({ name: 'contacts', type: 'jsonb', nullable: true, default: [] })
    contacts?: object;

    /**
     * Relations
     */
    @ManyToOne(() => Gym)
    @JoinColumn({name: 'gym_id'})
    gym?: Gym;

    @OneToMany((type) => LeadCall, (calls) => calls.lead)
    calls?: LeadCall[];

    @OneToMany((type) => LeadAppointment, (appoinments) => appoinments.lead)
    appoinments?: LeadAppointment[];

    @OneToMany((type) => LeadNote, (notes) => notes.lead)
    notes?: LeadNote[];

    @OneToMany((type) => LeadEmail, (emails) => emails.lead)
    emails?: LeadEmail[];

    @OneToMany((type) => LeadTask, (tasks) => tasks.lead)
    tasks?: LeadTask[];

    @OneToMany((type) => LeadNotification, (notifications) => notifications.lead)
    notifications?: LeadNotification[];

    @OneToMany((type) => Lead, (linkedAccounts) => linkedAccounts.parentLead, { cascade: true })
    linkedAccounts?: Lead[];

    @ManyToOne((type: any) => LeadCompany, (company: { leads: any }) => company.leads, {
        nullable: true,
    })
    @JoinColumn({ name: 'company_id' })
    company?: LeadCompany;

    @ManyToOne((type: any) => Country, (country: { leads: any }) => country.leads, {
        nullable: true,
    })
    @JoinColumn({ name: 'country_id', referencedColumnName: 'id' })
    country?: Country;

    @ManyToOne((type: any) => City, (city: { leads: any }) => city.leads, {
        nullable: true,
    })
    @JoinColumn({ name: 'city_id', referencedColumnName: 'id' })
    city?: City;

    @Column({ name: 't_and_c_signature_link', nullable: true })
    @Index()
    tAndCSignatureLink?: string;

    @ManyToOne(() => Lead, (lead: { linkedAccounts: any }) => lead.linkedAccounts, {
        nullable: true,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
        orphanedRowAction: 'delete', // remove orphan accounts !
    })
    @JoinColumn({ name: 'lead_id' })
    parentLead!: Lead;

    @ManyToOne(() => Admin)
    @JoinColumn({ name:'created_by_id', referencedColumnName: 'id' })
    createdBy: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}
