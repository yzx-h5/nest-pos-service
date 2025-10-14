import { Schema, model } from 'mongoose';
import { DocumentModel, DocumentState } from '../../domain/document';

const DOCUMENT_NAME = 'Document';

export const DocumentSchema = new Schema<DocumentModel>(
  {
    docId: {
      type: String,
      unique: true,
      required: true,
    },
    uid: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    name: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    size: {
      type: String,
    },
    data: {
      type: Buffer,
      required: true,
    },
    lastModified: {
      type: String,
    },
    arrayBuffer: {
      type: String,
    },
    webkitRelativePath: {
      type: String,
    },
    slice: {
      type: String,
    },
    stream: {
      type: String,
    },
    text: {
      type: String,
    },
    file: {
      type: Buffer,
    },
    state: {
      type: String,
      enum: Object.values(DocumentState),
      default: DocumentState.PENDING,  // 默认为审核中
      required: true,
    },
    reviewNote: {
      type: String,
      default: null,
    },
    createdUser: {
      type: String,
      required: true,
    },
    createdTime: {
      type: Date,
      default: Date.now,
    },
    updateTime: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: DOCUMENT_NAME,
  },
);

export default model<DocumentModel>(DOCUMENT_NAME, DocumentSchema);
