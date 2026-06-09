import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    ManyToOne,
    Index,
    JoinColumn,
    Unique,
    OneToOne
} from 'typeorm';
import {Length, IsEmail} from 'class-validator';
import {Status, CustomerGenderType} from './root/enums';
import {Country} from './Country';
import {City} from './City';
import {Gym} from './Gym';
import {MembershipStatus} from "../../schema/customer/enum";
import {Lead} from "./Lead";

@Entity({name: 'customers'})
@Unique("unique_biometric_user_id", ["gymId", "biometricUserId"])

export class Customer extends BaseEntity {

    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'first_name', nullable: true})
    @Length(1, 150)
    firstName!: string;

    @Column({name: 'middle_name', nullable: true})
    middleName?: string;

    @Column({name: 'last_name', nullable: true})
    lastName?: string;

    @JoinColumn({ name: 'gym_id' })
    @Column({ name: 'gym_id', nullable: true })
    gymId?: string;

    @Column({name: 'customer_code'})
    @Unique(['customer_code'])
    customerCode: string;

    @Column({ nullable: true })
    @Index()
    email?: string;

    @Column({ name: 'phone_code', nullable: true })
    phoneCode: string;

    @Column({ name: 'phone_number', nullable: true })
    phoneNumber: string;

    @Column({name: 'is_email_verified', default: false})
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

    @Column({name: 'photo', nullable: true})
    photo?: string;

    @Column('date', {name: 'dob', nullable: true})
    dob?: Date;

    @Column({ name: 'address', nullable: true })
    address?: string;

    @Column({name: 'city_id', nullable: true})
    cityId!: string;

    @Column({name: 'state_id', nullable: true})
    stateId!: string;

    @Column({name: 'country_id', nullable: true})
    countryId?: string;

    @Column({name: 'is_parent', nullable: true, default: false})
    isParent!: boolean;

    @JoinColumn({name: 'parent_customer_id'})
    @Column('uuid', {name: 'parent_customer_id', nullable: true})
    parentCustomerId?: string;

    @Column({name: 'biometric_user_id', nullable: true})
    biometricUserId?: string;

    @Column({name: 'biometric_uid', nullable: true})
    biometricUid?: string;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

    @JoinColumn({ name: 'company_id' })
    @Column('uuid', { name: 'company_id', nullable: true })
    @Index()
    companyId?: string;

    @Column('uuid', {name: 'created_by_id', nullable: true})
    @Index()
    createdById?: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    @Index()
    lastUpdatedById?: string;

    @Column({
        name: 'membership_status',
        type: 'enum',
        enum: MembershipStatus,
        nullable: true,
    })
    membershipStatus?: MembershipStatus;

    @JoinColumn({name: 'lead_id'})
    @Column({name: 'lead_id', nullable: true})
    leadId?: string;

    @Column({name: 'pt_pref', type: 'jsonb', nullable: true, default: []})
    ptPref?: object;

    @Column({name: 'gym_class_pref', type: 'jsonb', nullable: true, default: []})
    gymClassPref?: object;

    @Column({name: 'gym_pref', type: 'jsonb', nullable: true, default: []})
    gymPref?: object;

    @Column({name: 't_and_c_signature_link', nullable: true})
    @Index()
    tAndCSignatureLink?: string;

    @Column({name: 'x_app_source', nullable: true})
    @Index()
    xAppSource?: string;

    @Column({name: 'x_app_version', nullable: true})
    xAppVersion?: string;

    @Column({name: 'x_app_os', nullable: true})
    xAppOs?: string;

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

    @Column({name: 'is_linked_account', nullable: true, default: false})
    isLinkedAccount!: boolean;

    @Column({ name: 'marketing_consent_sms', default: false })
    marketingConsentSms!: boolean;

    @Column({ name: 'marketing_consent_email', default: false })
    marketingConsentEmail!: boolean;

    /**
     * Relations
     */

    @OneToMany((type) => Customer, (linkedCustomers) => linkedCustomers.parentCustomer, { cascade: true })
    linkedCustomers?: Customer[];

    @ManyToOne((type: any) => Customer, (parentCustomer: { linkedCustomers: any }) => parentCustomer.linkedCustomers, {
        nullable: true,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
        orphanedRowAction: 'delete', // remove orphan linkedCustomers if they have no customer parent !
    })
    @JoinColumn({name: 'parent_customer_id'})
    parentCustomer?: Customer;

    @ManyToOne(() => Gym)
    @JoinColumn({name: 'gym_id'})
    gym?: Gym;

    @OneToOne(() => Lead)
    @JoinColumn({name: 'lead_id'})
    lead: Lead;

    @JoinColumn({name: 'linked_account_id'})
    @Column({name: 'linked_account_id', nullable: true})
    linkedAccountId?: string;

    @ManyToOne((type: any) => Country, (country: { leads: any }) => country.leads, {
        nullable: true,
    })
    @JoinColumn({name: 'country_id', referencedColumnName: 'id'})
    country?: Country;

    @ManyToOne((type: any) => City, (city: { leads: any }) => city.leads, {
        nullable: true,
    })
    @JoinColumn({name: 'city_id', referencedColumnName: 'id'})
    city?: City;
}
