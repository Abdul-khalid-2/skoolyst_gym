import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    Index,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import {InstructorSession} from './InstructorSession';
import {AssignedInstructorSpeciality} from './AssignedInstructorSpeciality';
import {IsInt, Length, IsBoolean, IsEmail, IsFQDN, IsDate, Min, Max} from 'class-validator';

import {GenderType, Status} from "./root/enums";
import {SessionContract} from './SessionContract';
import {Gym} from './Gym';
import {Country} from './Country';
import {Admin} from "./Admin";

@Entity({name: 'instructors'})
export class Instructor extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'first_name'})
    @Length(1, 150)
    firstName!: string;

    @Column({name: 'last_name', nullable: true})
    @Length(1, 150)
    lastName?: string;

    @Column({nullable: true})
    @Length(1, 1000)
    description!: string;

    @Column()
    @IsEmail()
    email!: string;

    @Column({nullable: true})
    @Length(500)
    password!: string;

    @Column({name: 'phone_code', nullable: true})
    @Length(1, 4)
    phoneCode!: string;

    @Column({name: 'phone_number', nullable: true})
    @Length(1, 15)
    phoneNumber!: string;

    @Column({name: 'auth_id', nullable: true})
    authId!: string;

    @Column('uuid', {name: 'country_id', nullable: true})
    @Index()
    countryId!: string;

    @Column('uuid', {name: 'brand_id'})
    @Index()
    brandId!: string;

    @Column('uuid', {name: 'gym_id'})
    @Index()
    gymId!: string;

    @Column('uuid', {name: 'admin_id', nullable: true})
    adminId?: string;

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
        enum: GenderType,
        nullable: true,
    })
    gender!: GenderType;

    @Column({name: 'cover_photo', nullable: true})
    @IsFQDN()
    coverPhoto: string;

    @Column({name: 'photo', nullable: true})
    @IsFQDN()
    photo: string;

    @Column({name: 'private_coach', default: false})
    @IsBoolean()
    privateCoach: boolean;

    @Column('date', {name: 'dob', nullable: true})
    @IsDate()
    dob!: Date;

    @Column('decimal', {name: 'per_session_amount', precision: 16, scale: 3, default: 0.0})
    perSessionAmount!: number;

    // @Column('decimal', { name: 'follow_up_session_amount', precision: 16, scale: 3, default: 0.0 })
    // followUpSessionAmount!: number;

    @Column({name: 'social_media_references', type: 'jsonb', nullable: true})
    socialMediaReferences?: object;

    @Column({name: 'geo_location', type: 'geometry', nullable: true})
    geoLocation!: object;

    @Column({name: 'service_range', type: 'float', default: 1000})
    serviceRange: number;

    @Column({name: 'rating_score', type: 'float', default: 0.0})
    ratingScore!: number;

    @Column({name: 'is_online', default: false})
    @IsBoolean()
    isOnline: boolean;

    // @Column({ type: 'jsonb', nullable: true, default: [], array: true })
    // services?: object;

    @Column('uuid', {name: 'services', array: true, nullable: true})
    @Index()
    services: string[] = [];

    @Column({type: 'jsonb', nullable: true, default: []})
    certifications?: object;

    @Column({name: 'total_bookings', default: 0})
    @IsInt()
    totalBookings!: number;

    @Column({name: 'no_of_people_booked', default: 0})
    @IsInt()
    noOfPeopleBooked!: number;

    @Column({name: 'no_of_reviews', default: 0})
    @IsInt()
    noOfReviews!: number;

    @Column({name: 'favourite_instructors', type: 'text', array: true, nullable: true})
    favouriteInstructors: string[] = [];

    @Column({name: 'is_freelancer', default: false})
    @IsBoolean()
    isFreelancer!: boolean;

    @Column({name: 'created_from_admin', default: false})
    @IsBoolean()
    createdFromAdmin!: boolean;

    @Column('uuid', {name: 'created_by_id', nullable: true})
    createdById!: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    lastUpdatedById!: string;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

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

    /**
     * Relations
     */

    @ManyToOne((type: any) => Gym, (gym: { instructors: any }) => gym.instructors, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'gym_id', referencedColumnName: 'id'})
    gym!: Gym;

    @ManyToOne((type: any) => Country, (country: { instructors: any }) => country.instructors, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'country_id', referencedColumnName: 'id'})
    country!: Country;

    @OneToMany((type) => InstructorSession, (sessions) => sessions.instructor)
    sessions?: InstructorSession[];

    @OneToMany(
        (type) => AssignedInstructorSpeciality,
        (assignedInstructorSpecialities) => assignedInstructorSpecialities.instructor
    )
    assignedInstructorSpecialities!: AssignedInstructorSpeciality[];

    @OneToMany((type) => SessionContract, (sessionContracts) => sessionContracts.instructor)
    contracts!: SessionContract[];

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'created_by_id'})
    createdBy: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'last_updated_by_id', referencedColumnName: 'id'})
    lastUpdatedBy!: Admin;
}
