import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    JoinTable,
    ManyToMany, ManyToOne, JoinColumn
} from 'typeorm';
import { Length, IsEmail } from 'class-validator';
import {GenderType, Status} from './root/enums';
import { Role } from "./Role";
import { Brand } from "./Brand";
import { Gym } from "./Gym";
import {AdminType} from "../../schema/admin/enum";

@Entity({ name: 'admins' })
export class Admin extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'first_name' })
    @Length(1, 150)
    firstName!: string;

    @Column({ name: 'last_name', nullable: true })
    @Length(1, 1000)
    lastName?: string;

    @Column()
    @IsEmail()
    email!: string;

    @Column({ nullable: true })
    @Length(1)
    password!: string;

    @Column({name: 'phone_code', nullable: true})
    @Length(1, 4)
    phoneCode: string;

    @Column({name: 'phone_number', nullable: true})
    @Length(1, 15)
    phoneNumber: string;

    @Column({name: 'admin_type', type: 'enum', enum: AdminType, nullable: true})
    adminType: AdminType;

    @Column({
        name: 'gender',
        type: 'enum',
        enum: GenderType,
        nullable: true,
    })
    gender!: GenderType;

    @Column({ name: 'auth_id', nullable: true })
    authId!: string;

    @Column({ type: 'enum', enum: Status, default: Status.ACTIVE })
    status!: Status;

    @Column({ name: 'photo', nullable: true })
    photo?: string;

    // Flags for admin types
    @Column({ name: 'is_admin', default: true })
    isAdmin!: boolean;

    @Column({ name: 'is_instructor', default: false })
    isInstructor!: boolean;

    @Column('uuid', { name: 'instructor_id', nullable: true })
    instructorId?: string;

    @Column('uuid', { name: 'invite_link', nullable: true })
    inviteLink: string;

    @Column({ name: 'invite_expiry', nullable: true })
    inviteExpiry: Date;

    @Column({name: 'biometric_user_id', nullable: true})
    biometricUserId?: string;

    @Column({ name: 'batch_no', nullable: true })
    batchNo?: string;

    @Column({ name: 'external_id', nullable: true })
    externalId?: string;

    @Column({ name: 'external_username', nullable: true })
    externalUsername?: string;

    @Column('uuid', { name: 'created_by_id' })
    createdById!: string;

    @Column('uuid',{ name:'last_updated_by_id', nullable: true })
    lastUpdatedById: string;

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

    @Column({ name: 'is_sys_admin', default: false })
    isSysAdmin!: boolean;

    /**
     * Relations
     */
    @ManyToMany(() => Role)
    @JoinTable({
        name: 'admin_roles',
        joinColumn: { name: 'admin_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
    })
    roles: Role[];

    @ManyToMany(() => Brand)
    @JoinTable({
        name: 'brand_admins',
        joinColumn: { name: 'admin_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'brand_id', referencedColumnName: 'id' },
    })
    brands: Brand[];

    @ManyToMany(() => Gym)
    @JoinTable({
        name: 'gym_admins',
        joinColumn: { name: 'admin_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'gym_id', referencedColumnName: 'id' },
    })
    gyms: Gym[];

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}
