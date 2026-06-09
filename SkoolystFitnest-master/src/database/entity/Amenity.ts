import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, BaseEntity, UpdateDateColumn } from 'typeorm';
import { Length } from 'class-validator';
import { GlobalStatusType } from "../../schema/root/enum";

@Entity({ name: 'amenities' })
export class Amenity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  @Length(1, 150)
  name!: string;

  @Column({ nullable: true })
  @Length(1, 255)
  icon!: string;

  @Column({
    type: 'enum',
    enum: GlobalStatusType,
  })
  status!: GlobalStatusType;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt!: Date;
  /**
   * DB last update time.
   */
  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updatedAt!: Date;

  @Column('uuid', { name: 'created_by_id' })
  createdById!: string;

  @Column('uuid', { name: 'last_updated_by_id' })
  lastUpdatedById!: string;
}
