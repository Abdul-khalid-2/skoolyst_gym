import {Entity, PrimaryGeneratedColumn, Column, BaseEntity, OneToMany, Index, CreateDateColumn} from 'typeorm';
import { Length } from 'class-validator';

@Entity({ name: 'stripe_customers' })
export class StripeCustomer extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column()
    @Length(1, 150)
    name!: string;

    @Column('uuid', { name: 'brand_id' })
    @Index()
    brandId!: string;

    @Column()
    customerId!: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;
}
