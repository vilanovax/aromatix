#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/22f813ad741e1bd5ffe5dc2725709d4ece60cbd7eaf52d77df360adf1b3f7219/contract';
import endContract from '../../snapshots/22f813ad741e1bd5ffe5dc2725709d4ece60cbd7eaf52d77df360adf1b3f7219/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/dc8f454a74d56a754589f82df0c14cc1f7d81a589fa8f8f6a9ef08a737309938/contract';
import startContract from '../../snapshots/dc8f454a74d56a754589f82df0c14cc1f7d81a589fa8f8f6a9ef08a737309938/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'aroma',
        table: 'CatalogReport',
        constraint: 'CatalogReport_topic_check_14ecc761',
      }),
      this.createTable({
        schema: 'aroma',
        table: 'CatalogOffer',
        columns: [
          col('active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('checkedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('href', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('price', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sellerSlug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('source', 'text', {
            notNull: true,
            default: lit('admin'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('sponsored', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('stock', 'text', {
            notNull: true,
            default: lit('unknown'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('variantId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'CatalogOffer_source_check_c293eee4',
            `"source" IN ('bot', 'panel', 'admin', 'report')`,
          ),
          checkExpression(
            'CatalogOffer_stock_check_64ab9cf5',
            `"stock" IN ('in_stock', 'out_of_stock', 'unknown')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'aroma',
        table: 'CatalogVariant',
        columns: [
          col('concentration', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('condition', 'text', {
            notNull: true,
            default: lit('sealed'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('fillMl', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('perfumeSlug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('skuKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('volumeMl', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'CatalogVariant_condition_check_f5096fe5',
            `"condition" IN ('sealed', 'tester', 'decant', 'sample')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'aroma',
        table: 'OfferIngestLog',
        columns: [
          col('applied', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('detail', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('held', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sellerSlug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('skipped', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('source', 'text', {
            notNull: true,
            default: lit('bot'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('unchanged', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('unmatched', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'OfferIngestLog_source_check_c293eee4',
            `"source" IN ('bot', 'panel', 'admin', 'report')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'aroma',
        table: 'OfferMatchQueue',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('rawPayload', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('rawPerfume', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reason', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('resolvedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('sellerSlug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('open'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'OfferMatchQueue_status_check_342b8d8d',
            `"status" IN ('open', 'resolved', 'dismissed')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'aroma',
        table: 'PriceAlert',
        columns: [
          col('active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('maxPrice', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('variantId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'aroma',
        table: 'SellerApiKey',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('label', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('revokedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('sellerSlug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('tokenHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'aroma',
        table: 'CatalogReport',
        column: col('offerId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'aroma',
        table: 'CatalogReport',
        column: col('variantId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'aroma',
        table: 'CatalogShop',
        column: col('ingestChannel', 'text', {
          notNull: true,
          default: lit('manual'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'aroma',
        table: 'CatalogShop',
        column: col('kind', 'text', {
          notNull: true,
          default: lit('online'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'aroma',
        table: 'CatalogShop',
        column: col('ownerUserId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addUnique({
        schema: 'aroma',
        table: 'CatalogOffer',
        constraint: 'CatalogOffer_sellerSlug_variantId_key',
        columns: ['sellerSlug', 'variantId'],
      }),
      this.addCheckConstraint({
        schema: 'aroma',
        table: 'CatalogReport',
        constraint: 'CatalogReport_topic_check_52bbd964',
        expression: `"topic" IN ('price', 'identity', 'scent', 'shop', 'out_of_stock', 'wrong_price', 'wrong_match', 'other')`,
      }),
      this.addCheckConstraint({
        schema: 'aroma',
        table: 'CatalogShop',
        constraint: 'CatalogShop_ingestChannel_check_666bd782',
        expression: `"ingestChannel" IN ('bot', 'panel', 'manual')`,
      }),
      this.addCheckConstraint({
        schema: 'aroma',
        table: 'CatalogShop',
        constraint: 'CatalogShop_kind_check_798318b1',
        expression: `"kind" IN ('online', 'instagram', 'blogger', 'decant')`,
      }),
      this.addUnique({
        schema: 'aroma',
        table: 'CatalogVariant',
        constraint: 'CatalogVariant_skuKey_key',
        columns: ['skuKey'],
      }),
      this.addUnique({
        schema: 'aroma',
        table: 'CatalogVariant',
        constraint: 'CatalogVariant_perfumeSlug_concentration_volumeMl_condition_fil',
        columns: ['perfumeSlug', 'concentration', 'volumeMl', 'condition', 'fillMl'],
      }),
      this.addUnique({
        schema: 'aroma',
        table: 'PriceAlert',
        constraint: 'PriceAlert_userId_variantId_key',
        columns: ['userId', 'variantId'],
      }),
      this.addUnique({
        schema: 'aroma',
        table: 'SellerApiKey',
        constraint: 'SellerApiKey_tokenHash_key',
        columns: ['tokenHash'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'CatalogOffer',
        index: 'CatalogOffer_checkedAt_idx_c11795a9',
        columns: ['checkedAt'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'CatalogOffer',
        index: 'CatalogOffer_sellerSlug_active_idx_836447d6',
        columns: ['sellerSlug', 'active'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'CatalogOffer',
        index: 'CatalogOffer_sellerSlug_idx_daaa2136',
        columns: ['sellerSlug'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'CatalogOffer',
        index: 'CatalogOffer_variantId_idx_e16bb45d',
        columns: ['variantId'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'CatalogReport',
        index: 'CatalogReport_offerId_idx_18de2758',
        columns: ['offerId'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'CatalogShop',
        index: 'CatalogShop_kind_idx_c9ca668f',
        columns: ['kind'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'CatalogShop',
        index: 'CatalogShop_ownerUserId_idx_f93ae154',
        columns: ['ownerUserId'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'CatalogVariant',
        index: 'CatalogVariant_perfumeSlug_idx_cf34a880',
        columns: ['perfumeSlug'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'OfferIngestLog',
        index: 'OfferIngestLog_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'OfferIngestLog',
        index: 'OfferIngestLog_sellerSlug_createdAt_idx_0b93ec2c',
        columns: ['sellerSlug', 'createdAt'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'OfferIngestLog',
        index: 'OfferIngestLog_sellerSlug_idx_daaa2136',
        columns: ['sellerSlug'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'OfferMatchQueue',
        index: 'OfferMatchQueue_sellerSlug_idx_daaa2136',
        columns: ['sellerSlug'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'OfferMatchQueue',
        index: 'OfferMatchQueue_status_createdAt_idx_58610442',
        columns: ['status', 'createdAt'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'PriceAlert',
        index: 'PriceAlert_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'PriceAlert',
        index: 'PriceAlert_variantId_active_idx_45348360',
        columns: ['variantId', 'active'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'PriceAlert',
        index: 'PriceAlert_variantId_idx_e16bb45d',
        columns: ['variantId'],
      }),
      this.createIndex({
        schema: 'aroma',
        table: 'SellerApiKey',
        index: 'SellerApiKey_sellerSlug_idx_daaa2136',
        columns: ['sellerSlug'],
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'CatalogOffer',
        foreignKey: {
          name: 'CatalogOffer_sellerSlug_fkey',
          columns: ['sellerSlug'],
          references: { schema: 'aroma', table: 'CatalogShop', columns: ['slug'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'CatalogOffer',
        foreignKey: {
          name: 'CatalogOffer_variantId_fkey',
          columns: ['variantId'],
          references: { schema: 'aroma', table: 'CatalogVariant', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'CatalogShop',
        foreignKey: {
          name: 'CatalogShop_ownerUserId_fkey',
          columns: ['ownerUserId'],
          references: { schema: 'aroma', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'CatalogVariant',
        foreignKey: {
          name: 'CatalogVariant_perfumeSlug_fkey',
          columns: ['perfumeSlug'],
          references: { schema: 'aroma', table: 'CatalogPerfume', columns: ['slug'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'OfferIngestLog',
        foreignKey: {
          name: 'OfferIngestLog_sellerSlug_fkey',
          columns: ['sellerSlug'],
          references: { schema: 'aroma', table: 'CatalogShop', columns: ['slug'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'OfferMatchQueue',
        foreignKey: {
          name: 'OfferMatchQueue_sellerSlug_fkey',
          columns: ['sellerSlug'],
          references: { schema: 'aroma', table: 'CatalogShop', columns: ['slug'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'PriceAlert',
        foreignKey: {
          name: 'PriceAlert_userId_fkey',
          columns: ['userId'],
          references: { schema: 'aroma', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'PriceAlert',
        foreignKey: {
          name: 'PriceAlert_variantId_fkey',
          columns: ['variantId'],
          references: { schema: 'aroma', table: 'CatalogVariant', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'aroma',
        table: 'SellerApiKey',
        foreignKey: {
          name: 'SellerApiKey_sellerSlug_fkey',
          columns: ['sellerSlug'],
          references: { schema: 'aroma', table: 'CatalogShop', columns: ['slug'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
