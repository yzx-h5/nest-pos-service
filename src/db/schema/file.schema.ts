import { Schema, model, Document } from 'mongoose';

const DOCUMENT_NAME = 'Document';

export const DocumentSchema = new Schema(
  {
    docId: {
      type: String,
      unique: true,
      required: true,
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
      type: String,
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

export interface DocumentModel extends Document {
  docId: string;
  name: string;
  type: string;
  size: string;
  data: string;
  lastModified: string;
  arrayBuffer: string;
  webkitRelativePath: string;
  slice: string;
  stream: string;
  text: string;
  file: Buffer;
  createdUser: string;
  createdTime: Date;
  updateTime: Date;
}

export default model<DocumentModel>(DOCUMENT_NAME, DocumentSchema);
