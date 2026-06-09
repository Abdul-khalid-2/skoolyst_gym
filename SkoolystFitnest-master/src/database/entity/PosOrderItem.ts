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
import {IsInt} from 'class-validator';
import {PosOrder} from './PosOrder';
import {PosProduct} from './PosProduct';
import {PosOrderStatus} from "../../schema/pos-order/enum";

@Entity({name: 'pos_order_items'})
export class PosOrderItem extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'name', nullable: true })
    name: string;

    @JoinColumn({name: 'pos_order_id'})
    @Column('uuid', {name: 'pos_order_id'})
    @Index()
    posOrderId!: string;

    @JoinColumn({name: 'pos_product_id'})
    @Column('uuid', {name: 'pos_product_id'})
    @Index()
    posProductId!: string;

    @Column('uuid', {name: 'customer_id', nullable: true})
    @Index()
    customerId!: string;

    @Column('decimal', {name: 'amount', precision: 16, scale: 3})
    amount!: number;

    @Column({name: 'quantity', default: 0})
    @IsInt()
    quantity!: number;

    @Column({name: 'vat_adjusted', default: false})
    vatAdjusted!: Boolean;

    @Column({name: 'status', type: 'enum', enum: PosOrderStatus, default: PosOrderStatus.ACTIVE})
    status!: PosOrderStatus;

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

    @ManyToOne((type: any) => PosOrder, (posOrder: any) => posOrder.items, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'pos_order_id', referencedColumnName: 'id'})
    posOrder!: PosOrder;

    @ManyToOne((type: any) => PosProduct, (posProduct: any) => posProduct.items, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'pos_product_id', referencedColumnName: 'id'})
    posProduct!: PosProduct;
}
