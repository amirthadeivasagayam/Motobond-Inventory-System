import React from 'react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';

export default function Sidebar({ isOpen, onClose }) {
  return (
    <nav className={`sidebar ${isOpen ? 'open' : ''}`}>
      <ul>
        <li>
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')} onClick={onClose}>
            Home
          </NavLink>
        </li>
        <li>
          <NavLink to="/employee" className={({ isActive }) => (isActive ? 'active' : '')} onClick={onClose}>
            Employee Portal
          </NavLink>
        </li>
        <li>
          <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')} onClick={onClose}>
            Admin Portal
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
