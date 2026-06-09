import {Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany, BaseEntity, UpdateDateColumn, ManyToOne, JoinColumn, Index, Unique} from 'typeorm';
import { Length, IsBoolean } from 'class-validator';
import { Brand } from './Brand';
import { GymDevice } from './GymDevice';
import {GymPaymentGateway, TaxMode, Status} from "./root/enums";
import {CustomerCardToken} from "./CustomerCardToken";
import { GymOperatingHour } from './GymOperatingHour';
import { GymStudio } from './GymStudio';
import {Admin} from "./Admin";
import {City} from "./City";

@Entity({ name: 'gyms' })
export class Gym extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column()
    @Length(1, 150)
    name!: string;

    @Column('uuid', { name: 'brand_id' })
    @Index()
    brandId!: string;

    @Column({ nullable: false })
    @Unique(['prefix'])
    prefix: string;

    @Column({ nullable: true })
    @Length(1, 1000)
    description!: string;

    @Column()
    @Length(1, 255)
    email!: string;

    @Column({ nullable: true })
    logo: string;

    @Column({name: 'phone_code', nullable: true})
    @Length(1, 4)
    phoneCode!: string;

    @Column({name: 'phone_number', nullable: true})
    @Length(1, 15)
    phoneNumber!: string;

    @Column({ name: 'short_address', nullable: true })
    @Length(1, 255)
    shortAddress!: string;

    @Column({ name: 'street', nullable: true })
    @Length(1, 255)
    street!: string;

    @Column({ name: 'building', nullable: true })
    @Length(1, 200)
    building!: string;

    @Column({ name: 'floor_no', nullable: true })
    @Length(1, 50)
    floorNo!: string;

    @Column({ name: 'unit_number', nullable: true })
    unitNumber!: string;

    @Column({ name: 'city_id', nullable: true })
    cityId!: string;

    @Column({ name: 'zip_code', nullable: true })
    zipCode!: string;

    @Column({ name: 'state_id', nullable: true })
    stateId!: string;

    @Column({ name: 'geo_location', type: 'geometry', nullable: true })
    geoLocation!: object;

    @Column({ name: 'is_payment_gateway_enabled', default: false, nullable: true })
    @IsBoolean()
    isPaymentGatewayEnabled?: boolean;

    @Column({ enum: Status, default: Status.INACTIVE })
    status!: Status;

    @Column({ name: 'gs_reminder', default: false, nullable: true })
    gsReminder?: boolean;

    @Column({ name: 'gs_api_key', nullable: true })
    gsApiKey?: string;

    @Column({ name: 'gs_source_no', nullable: true })
    gsSourceNo?: string;

    @Column({ name: 'gs_source_name', nullable: true })
    gsSourceName?: string;

    @Column({ name: 'gs_template', nullable: true })
    gsTemplate?: string;

    @Column({ name: 'device_ip', nullable: true })
    deviceIp?: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    @UpdateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        onUpdate: 'CURRENT_TIMESTAMP(6)',
        name: 'updated_at',
    })
    updatedAt!: Date;

    @Column('uuid', { name: 'created_by_id' })
    createdById!: string;

    @Column('uuid', { name: 'last_updated_by_id', nullable: true })
    lastUpdatedById!: string;

    @Column({ name: 'is_split_payment_membership_disabled', default: false, nullable: true })
    @IsBoolean()
    allowMembershipOnFullPayment?: boolean;

    @Column({
        name: 'taxMode',
        type: 'enum',
        enum: TaxMode,
        nullable: false,
    })
    taxMode: TaxMode;

    @Column({ name: 'payment_provider', nullable: true })
    paymentProvider?: GymPaymentGateway;

    /**
     * Relations
     */
    @OneToMany(() => GymOperatingHour, (operatingHours:GymOperatingHour) => operatingHours.gym)
    operatingHours?: GymOperatingHour[];

    @OneToMany(() => GymStudio, (studios:GymStudio) => studios.gym)
    studios?: GymStudio[];

    @ManyToOne(() => Brand, (brand:Brand) => brand.gyms, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'brand_id' })
    brand!: Brand;

    @ManyToOne(() => City)
    @JoinColumn({ name: 'city_id', referencedColumnName: 'id' })
    city!: City;

    @OneToMany(() => GymDevice, (gymDevices:GymDevice) => gymDevices.gym)
    gymDevices?: GymDevice[];

    @OneToMany(() => CustomerCardToken,(customerCardToken:CustomerCardToken)=>customerCardToken.gym)
    customerCardToken!: CustomerCardToken

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}