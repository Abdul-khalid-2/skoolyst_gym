import {Entity, PrimaryGeneratedColumn, Column, BaseEntity, Index} from 'typeorm';
import { Length } from 'class-validator';
import { GlobalStatusType } from "../../schema/root/enum";

@Entity({ name: 'expense_categories' })
export class ExpenseCategory extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column()
    @Length(1, 30)
    name!: string;

    @Column("uuid", { name: 'parent_id' , nullable: true })
    @Index()
    parentId!: string;

    @Column({
        type: 'enum',
        enum: GlobalStatusType,
        default: GlobalStatusType.ACTIVE
    })
    status!: GlobalStatusType;

    // @ManyToOne(() => ExpenseCategory)
    // @JoinColumn({ name: 'parent_id' })
    // expenseCategory!: ExpenseCategory;
}
