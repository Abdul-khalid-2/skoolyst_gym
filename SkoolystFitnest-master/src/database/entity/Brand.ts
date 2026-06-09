import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    OneToMany,
    Index,
    OneToOne
} from 'typeorm';
import { Length, IsEmail, IsUUID } from 'class-validator';
import { Gym } from './Gym';
import { Country } from './Country';
import { Status } from "./root/enums";
import {Admin} from "./Admin";
import {Subscription} from "./Subscription";

@Entity({ name: 'brands' })
export class Brand extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column()
    @Length(1, 150)
    name!: string;

    @Column()
    @Length(1, 255)
    @IsEmail()
    email!: string;

    @Column({ nullable: true })
    logo?: string;

    @Column({ name: 'legal_name' })
    @Length(1, 255)
    legalName!: string;

    @Column({name: 'phone_code'})
    @Length(1, 4)
    phoneCode!: string;

    @Column({name: 'phone_number'})
    @Length(1, 15)
    phoneNumber!: string;

    @JoinColumn({ name: 'country_id' })
    @Column('uuid', { name: 'country_id' })
    @Index()
    @IsUUID()
    countryId!: string;

    @Column({ enum: Status, default: Status.ACTIVE })
    status!: Status;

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

    @Column('uuid', { name: 'created_by_id' })
    @JoinColumn({ name:'created_by_id' })
    createdById!: string;

    @Column('uuid', { name: 'last_updated_by_id', nullable: true })
    lastUpdatedById?: string;

    @Column('uuid', { name: 'app_id', nullable: true })
    @Index()
    appId?: string;

    /**
     * Relations
     */

    @ManyToOne(() => Country, (country:Country) => country.brands, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'country_id', referencedColumnName: 'id' })
    country!: Country;

    @OneToMany(() => Gym, (gyms:Gym) => gyms.brand)
    gyms?: Gym[];

    @ManyToOne(() => Admin)
    @JoinColumn({ name:'created_by_id' })
    createdBy: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;

    @OneToOne(() => Subscription, (subscription) => subscription.brand, { cascade: true })
    subscription: Subscription;
}