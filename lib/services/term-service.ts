import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Term } from '@/lib/types/billing';

export class TermService {
  private getTermsCollection(schoolId: string) {
    return collection(db, 'schools', schoolId, 'terms');
  }

  async createTerm(
    schoolId: string,
    termData: Omit<Term, 'id' | 'createdAt' | 'status'>
  ): Promise<string> {
    const termsRef = this.getTermsCollection(schoolId);

    // Determine status based on dates
    const now = new Date();
    const status = this.determineTermStatus(
      termData.startDate.toDate(),
      termData.endDate.toDate(),
      now
    );

    const docRef = await addDoc(termsRef, {
      ...termData,
      status,
      createdAt: Timestamp.now(),
    });

    return docRef.id;
  }

  async updateTerm(
    schoolId: string,
    termId: string,
    termData: Partial<Omit<Term, 'id' | 'createdAt'>>
  ): Promise<void> {
    const termRef = doc(db, 'schools', schoolId, 'terms', termId);

    // Recalculate status if dates are being updated
    if (termData.startDate || termData.endDate) {
      const updates: any = { ...termData };

      // Fetch current term to get missing dates if only one is updated
      const termSnap = await getDocs(query(
        this.getTermsCollection(schoolId),
        where('__name__', '==', termId)
      ));

      if (!termSnap.empty) {
        const currentTerm = termSnap.docs[0].data() as Term;
        const startDate = termData.startDate?.toDate() || currentTerm.startDate.toDate();
        const endDate = termData.endDate?.toDate() || currentTerm.endDate.toDate();

        updates.status = this.determineTermStatus(startDate, endDate, new Date());
      }

      await updateDoc(termRef, updates);
    } else {
      await updateDoc(termRef, termData);
    }
  }

  async deleteTerm(schoolId: string, termId: string): Promise<void> {
    const termRef = doc(db, 'schools', schoolId, 'terms', termId);
    await deleteDoc(termRef);
  }

  async getTerms(schoolId: string): Promise<Term[]> {
    const termsRef = this.getTermsCollection(schoolId);
    const q = query(termsRef, orderBy('startDate', 'desc'));
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Term[];
  }

  async getCurrentTerm(schoolId: string): Promise<Term | null> {
    const termsRef = this.getTermsCollection(schoolId);
    const q = query(termsRef, where('status', '==', 'current'));
    const snapshot = await getDocs(q);

    if (snapshot.empty) return null;

    return {
      id: snapshot.docs[0].id,
      ...snapshot.docs[0].data(),
    } as Term;
  }

  async getUpcomingTerms(schoolId: string): Promise<Term[]> {
    const termsRef = this.getTermsCollection(schoolId);
    const q = query(
      termsRef,
      where('status', '==', 'upcoming'),
      orderBy('startDate', 'asc')
    );
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Term[];
  }

  async updateTermStatuses(schoolId: string): Promise<void> {
    const terms = await this.getTerms(schoolId);
    const now = new Date();

    const updatePromises = terms.map((term) => {
      const newStatus = this.determineTermStatus(
        term.startDate.toDate(),
        term.endDate.toDate(),
        now
      );

      if (newStatus !== term.status) {
        return this.updateTerm(schoolId, term.id, { status: newStatus });
      }
      return Promise.resolve();
    });

    await Promise.all(updatePromises);
  }

  private determineTermStatus(
    startDate: Date,
    endDate: Date,
    currentDate: Date
  ): 'upcoming' | 'current' | 'past' {
    if (currentDate < startDate) {
      return 'upcoming';
    } else if (currentDate > endDate) {
      return 'past';
    } else {
      return 'current';
    }
  }
}

export const termService = new TermService();
