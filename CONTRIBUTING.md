# Contributing to NeuroFlow Canvas

Thank you for your interest in contributing to NeuroFlow Canvas! We welcome contributions from developers of all skill levels.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Submitting Changes](#submitting-changes)
- [Coding Standards](#coding-standards)
- [Reporting Issues](#reporting-issues)

## Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment. Be constructive in your feedback and welcoming to new contributors.

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- A modern web browser (Chrome, Firefox, Safari, Edge)
- A Google Gemini API key (for testing AI features)
- Git for version control

### Development Setup

1. **Fork the repository**
   ```bash
   # Click the "Fork" button on GitHub
   ```

2. **Clone your fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/neuroflow.git
   cd neuroflow
   ```

3. **Add the upstream remote**
   ```bash
   git remote add upstream https://github.com/ORIGINAL_OWNER/neuroflow.git
   ```

4. **Install dependencies**
   ```bash
   npm install
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open in browser**
   ```
   http://localhost:5173
   ```

## Making Changes

### Branch Strategy

1. **Create a new branch** for your feature or bugfix:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bugfix-name
   ```

2. **Make your changes** following our coding standards

3. **Test your changes** thoroughly:
   - Run the development server
   - Test all affected features
   - Ensure no existing functionality is broken

4. **Commit your changes** with clear messages:
   ```bash
   git add .
   git commit -m "feat: add new node type for XYZ"
   # or
   git commit -m "fix: resolve issue with node resizing"
   ```

### Commit Message Format

We follow conventional commits:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

Examples:
```
feat: add support for Claude AI model
fix: prevent node from moving during resize
docs: update README with new features
```

## Submitting Changes

### Pull Request Process

1. **Update your branch** with the latest changes:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Push to your fork**:
   ```bash
   git push origin feature/your-feature-name
   ```

3. **Create a Pull Request** on GitHub:
   - Provide a clear title
   - Describe your changes in detail
   - Reference related issues
   - Add screenshots if applicable
   - Ensure all CI checks pass

### Pull Request Checklist

Before submitting your PR, ensure:

- [ ] Code follows our coding standards
- [ ] Changes are tested thoroughly
- [ ] Documentation is updated (if needed)
- [ ] Commit messages are clear and follow format
- [ ] No console errors or warnings
- [ ] All existing tests pass
- [ ] New tests are added (if applicable)

## Coding Standards

### TypeScript

- Use TypeScript for all new code
- Define proper types and interfaces
- Avoid `any` type when possible
- Use meaningful variable and function names

### React

- Use functional components with hooks
- Follow React best practices
- Keep components small and focused
- Use proper prop types or TypeScript interfaces

### CSS/Styling

- Use Tailwind CSS for styling
- Follow the glassmorphism design system
- Keep styles consistent with existing components
- Use responsive design principles

### File Organization

- Keep related files in appropriate directories
- Use descriptive filenames
- Follow the existing project structure
- Add comments for complex logic

## Reporting Issues

### Before Reporting

1. Check existing issues to avoid duplicates
2. Search the documentation
3. Verify the issue still exists in the latest version

### Issue Template

When reporting an issue, please include:

- **Title**: Clear and descriptive
- **Description**: Detailed explanation of the issue
- **Steps to Reproduce**: Step-by-step instructions
- **Expected Behavior**: What should happen
- **Actual Behavior**: What actually happens
- **Screenshots**: If applicable
- **Environment**:
  - Browser and version
  - Operating system
  - Node.js version
  - Project version

### Feature Requests

For feature requests, please include:

- **Title**: Clear and descriptive
- **Description**: Detailed explanation of the feature
- **Use Case**: Why this feature is needed
- **Proposed Solution**: How you envision it working
- **Alternatives Considered**: Other approaches you've thought of

## Development Guidelines

### Adding New Nodes

1. Create a new component in `components/nodes/`
2. Follow the existing node structure
3. Implement proper TypeScript interfaces
4. Add input/output handles as needed
5. Update the node registry in `App.tsx`
6. Add documentation for the new node

### Adding New Services

1. Create a new service in `services/`
2. Follow the existing service pattern
3. Implement proper error handling
4. Add TypeScript types
5. Document the service API

### UI/UX Guidelines

- Maintain the glassmorphism design system
- Ensure responsive design
- Provide clear visual feedback
- Follow accessibility best practices
- Test on multiple browsers

## Testing

### Manual Testing

- Test all features you modify
- Test on multiple browsers
- Test with different screen sizes
- Test edge cases

### Automated Testing (Future)

We plan to add automated testing. When available:

- Write tests for new features
- Ensure all tests pass
- Maintain test coverage

## Questions?

If you have questions:

1. Check the documentation
2. Search existing issues and discussions
3. Ask in a new issue with the "question" label

## Recognition

Contributors will be recognized in:
- The contributors list in README
- Release notes for their contributions
- Special recognition for significant contributions

Thank you for contributing to NeuroFlow Canvas! 🚀
