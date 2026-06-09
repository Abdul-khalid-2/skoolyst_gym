import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    Index
} from 'typeorm';
import { Length } from 'class-validator';
import { OrderType } from "../../schema/root/enum";

@Entity({name: 'payment_methods'})
export class PaymentMethod extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({
        name: 'order_type',
        type: 'enum',
        enum: OrderType,
    })
    @Index()
    orderType!: OrderType;

    @Column('uuid', { name: 'order_reference_id' })
    @Index()
    orderReferenceId!: string;

    @Column({name: 'payment_scheme', nullable: true})
    @Length(1, 150)
    paymentScheme!: string;

    @Column({nullable: true})
    @Length(1, 150)
    provider!: string;

    @Column({name: 'payment_method', type: 'jsonb', nullable: true})
    paymentMethod?: object;

    @Column({name: 'customer_card_token_snapshot', type: 'jsonb', nullable: true})
    customerCardTokenSnapshot!: object;

    @Column('uuid', {name: 'coc_card_id', nullable: true})
    cocCardId?: string;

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
}
