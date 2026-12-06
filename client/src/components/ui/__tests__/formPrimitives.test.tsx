/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Button } from '../Button';
import { Input } from '../Input';
import { Select } from '../Select';
import { TextArea } from '../TextArea';

describe('Button', () => {
  it('defaults to type="button" and does not submit a form', () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button>Save</Button>
      </form>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('honours an explicit submit type', () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit">Save</Button>
      </form>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('stays disabled and announces busy while loading', () => {
    render(<Button isLoading>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('cannot be re-enabled by a caller passing disabled={false} while loading', () => {
    render(<Button isLoading disabled={false}>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});

describe('field error association', () => {
  it('links an Input error to the control', () => {
    render(<Input label="Amount" error="Amount is required" />);
    const input = screen.getByLabelText('Amount');
    const message = screen.getByText('Amount is required');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', message.id);
    expect(message.id).toBeTruthy();
  });

  it('links a Select error to the control', () => {
    render(
      <Select label="Currency" error="Choose a currency">
        <option value="USD">USD</option>
      </Select>
    );
    const select = screen.getByLabelText('Currency');
    const message = screen.getByText('Choose a currency');

    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAttribute('aria-describedby', message.id);
  });

  it('links a TextArea error to the control', () => {
    render(<TextArea label="Notes" error="Notes are too long" />);
    const textarea = screen.getByLabelText('Notes');
    const message = screen.getByText('Notes are too long');

    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('aria-describedby', message.id);
  });

  it('keeps an existing aria-describedby alongside the error id', () => {
    render(
      <>
        <span id="hint">Use the local rate</span>
        <Input label="Amount" error="Amount is required" aria-describedby="hint" />
      </>
    );
    const input = screen.getByLabelText('Amount');
    const message = screen.getByText('Amount is required');

    expect(input).toHaveAttribute('aria-describedby', `hint ${message.id}`);
  });
});
