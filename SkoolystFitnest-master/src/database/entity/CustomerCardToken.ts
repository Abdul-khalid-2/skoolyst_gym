import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import {Length, IsInt} from 'class-validator';
import {CustomerCardTokenSource} from './root/enums';
import {Gym} from './Gym';
import {CustomerCardTokenStatuses} from '../../schema/customer-card-token/enum';

@Entity({name: 'customer_card_tokens'})
export class CustomerCardToken extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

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

    @Column({name: 'type', nullable: true})
    @Length(0, 100)
    type?: string;

    @Column({name: 'source_token', nullable: true})
    @Index()
    sourceToken!: string;

    @Column({name: 'customer_token', nullable: true})
    @Index()
    customerToken!: string;

    @Column('uuid', {name: 'customer_id', nullable: true})
    @Index()
    customerId!: string;

    @Column({name: 'expiry_month', nullable: true})
    @IsInt()
    expiryMonth!: number;

    @Column({name: 'expiry_year', nullable: true})
    @IsInt()
    expiryYear!: number;

    @Column({name: 'name', nullable: true})
    name!: string;

    @Column({name: 'scheme', nullable: true})
    scheme!: string;

    @Column({name: 'last_4', nullable: true})
    @Length(0, 4)
    last4!: string;

    @Column({name: 'bin', nullable: true})
    @Length(0, 4)
    bin!: string;

    @Column({name: 'card_type', nullable: true})
    cardType!: string;

    @Column({name: 'card_category', nullable: true})
    cardCategory!: string;

    @Column({name: 'issuer', nullable: true})
    issuer!: string;

    @Column({name: 'issuer_country', nullable: true})
    @Index()
    @Length(0, 2)
    issuerCountry!: string;

    @Column({name: 'product_id', nullable: true})
    @Length(0, 100)
    productId!: string;

    @Column({name: 'product_type', nullable: true})
    @Length(0, 100)
    productType!: string;

    @Column({name: 'payment_provider', nullable: true})
    @Index()
    @Length(0, 100)
    paymentProvider!: string;

    @Column({
        name: 'status',
        type: 'enum',
        enum: CustomerCardTokenStatuses,
        default: CustomerCardTokenStatuses.ACTIVE,
    })
    status!: CustomerCardTokenStatuses;

    @Column({name: 'is_default', default: false, nullable: true})
    isDefault!: boolean;

    @Column({name: 'provider_raw', type: 'text', nullable: true})
    providerRaw!: string;

    @Column({
        name: 'source',
        type: 'enum',
        enum: CustomerCardTokenSource,
        default: CustomerCardTokenSource.MOBILE,
    })
    source!: CustomerCardTokenSource;

    @Column('uuid', {name: 'gym_id', nullable: true})
    gymId?: string;

    @Column({nullable: true})
    fingerprint?: string;

    @Column({nullable: true})
    message?: string;

    @Column({name: 'agreement_id', nullable: true})
    agreementId?: string;

    @Column({name: 'contract_id', nullable: true})
    contractId?: string;

    /**
     * Relations
     */
    @ManyToOne(() => Gym, (gym: Gym) => gym.customerCardToken, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'gym_id'})
    gym?: Gym
}
